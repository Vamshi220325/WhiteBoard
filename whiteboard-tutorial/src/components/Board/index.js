import { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import rough from "roughjs";
import boardContext from "../../store/board-context";
import { TOOL_ACTION_TYPES, TOOL_ITEMS } from "../../constants";
import toolboxContext from "../../store/toolbox-context";
import socket, { ensureSocketAuth } from "../../utils/socket";
import { useNavigate } from "react-router-dom";

import classes from "./index.module.css";

import {
  getSvgPathFromStroke,
  brushOptions,
} from "../../utils/element";
import getStroke from "perfect-freehand";
import axios from "axios";
import { API_URL } from "../../config";


// Building a brush outline is the expensive part of drawing. Every stroke used to be
// rebuilt on every mouse move; now each one is built once and cached against its
// points array (a stroke gets a new array only while it is being drawn).
const brushPathCache = new WeakMap();
const getBrushPath = (element) => {
  const points = element.points || [];
  const cached = brushPathCache.get(points);
  if (cached && cached.size === element.size) return cached.path;
  const path = new Path2D(getSvgPathFromStroke(getStroke(points, brushOptions(element.size))));
  brushPathCache.set(points, { size: element.size, path });
  return path;
};

function Board({ id }) {
  const canvasRef = useRef();
  const textAreaRef = useRef();

  const {
    elements,
    toolActionType,
    boardMouseDownHandler,
    boardMouseMoveHandler,
    boardMouseUpHandler,
    textAreaBlurHandler,
    undo,
    redo,
    setCanvasId,
    setElements,
    setHistory
  } = useContext(boardContext);
  const { toolboxState } = useContext(toolboxContext);

  const token = localStorage.getItem("whiteboard_user_token");
  const navigate = useNavigate();
  const { setUserLoginStatus, resetBoard } = useContext(boardContext);

  const [isAuthorized, setIsAuthorized] = useState(true);
  const [accessMessage, setAccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(Boolean(id));

  // Elements that arrived from the server; used so we never echo them back.
  const remoteElementsRef = useRef(null);
  const applyRemoteElements = (incoming) => {
    const next = Array.isArray(incoming) ? incoming : [];
    remoteElementsRef.current = next;
    setElements(next);
  };

  // Which board the live connection has already delivered, so the slower HTTP
  // response can't overwrite newer data from the socket.
  const socketLoadedRef = useRef(null);

  useLayoutEffect(() => {
    if (!id) return;
    // Wipe the previous board right away (before paint) so it never flashes on the
    // new one, and so nothing from it can be drawn on or saved into this board.
    resetBoard();
    remoteElementsRef.current = null;
    socketLoadedRef.current = null;
    setIsLoading(true);
    // A new board starts editable; the old code never reset this, so one
    // "unauthorized" locked every board until a full page reload.
    setIsAuthorized(true);
    setAccessMessage("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!id) return;

    const join = () => socket.emit("joinCanvas", { canvasId: id });
    const onUpdate = (updatedElements) => applyRemoteElements(updatedElements);
    const onLoad = (initialElements) => {
      socketLoadedRef.current = id;
      applyRemoteElements(initialElements);
      setHistory(Array.isArray(initialElements) ? initialElements : []);
      setIsLoading(false);
    };
    const onUnauthorized = (data) => {
      console.log(data?.message);
      setIsAuthorized(false);
      setIsLoading(false);
      setAccessMessage(data?.message || "You don't have access to edit this board.");
    };

    socket.on("receiveDrawingUpdate", onUpdate);
    socket.on("loadCanvas", onLoad);
    socket.on("unauthorized", onUnauthorized);
    // Re-join after every (re)connect: rooms are lost when the connection drops,
    // e.g. when the server restarts or the free-tier host wakes up.
    socket.on("connect", join);

    // Reconnects with the current token if it changed since page load (login without reload).
    const reconnecting = ensureSocketAuth();
    if (!reconnecting && socket.connected) join();

    return () => {
      socket.off("receiveDrawingUpdate", onUpdate);
      socket.off("loadCanvas", onLoad);
      socket.off("unauthorized", onUnauthorized);
      socket.off("connect", join);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    // Ignore the response if the user has already switched to another board.
    let cancelled = false;
    const fetchCanvasData = async () => {
      if (id && token) {
        try {
          const response = await axios.get(`${API_URL}/api/canvas/load/${id}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (cancelled) return;
          setCanvasId(id); // Set the current canvas ID
          // The live connection's copy is newer (the database is written with a short
          // delay), so only use this one if the socket hasn't delivered yet.
          if (socketLoadedRef.current !== id) {
            applyRemoteElements(response.data.elements);
            setHistory(response.data.elements);
          }
          setIsLoading(false);
        } catch (error) {
          if (cancelled) return;
          setIsLoading(false);
          const status = error.response?.status;
          if (status === 401) {
            // Token expired (they last 7 days) or is invalid: sign in again.
            localStorage.removeItem("whiteboard_user_token");
            setUserLoginStatus(false);
            navigate("/login", { replace: true, state: { from: `/board/${id}`, expired: true } });
            return;
          }
          if (status === 403 || status === 404) {
            setIsAuthorized(false);
            setAccessMessage(
              status === 404
                ? "This board doesn't exist anymore."
                : "This board hasn't been shared with you."
            );
          }
          console.error("Error loading canvas:", error);
        }
      }
    };

    fetchCanvasData();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, token]);

  // Send local changes to collaborators: only real local edits (never what just came
  // from the server), at most once every SEND_INTERVAL ms while drawing, plus a final
  // send so the last state always goes out. The old code sent the whole board on every
  // mouse move, which flooded the server and the database.
  const SEND_INTERVAL = 60;
  const lastSentRef = useRef({ id, elements });
  const pendingRef = useRef(null);
  const timerRef = useRef(null);
  const lastEmitAtRef = useRef(0);

  const flushPending = () => {
    clearTimeout(timerRef.current);
    timerRef.current = null;
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (!pending) return;
    lastEmitAtRef.current = Date.now();
    socket.emit("drawingUpdate", pending);
  };

  useEffect(() => {
    const last = lastSentRef.current;
    lastSentRef.current = { id, elements };
    if (!id || last.id !== id || last.elements === elements) return; // board switch / mount
    if (elements === remoteElementsRef.current) return; // came from the server
    if (!isAuthorized || isLoading) return;

    pendingRef.current = { canvasId: id, elements };
    const wait = SEND_INTERVAL - (Date.now() - lastEmitAtRef.current);
    if (wait <= 0) {
      flushPending();
    } else if (!timerRef.current) {
      timerRef.current = setTimeout(flushPending, wait);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elements, id, isAuthorized, isLoading]);

  // Don't lose the last change when leaving a board or the page.
  useEffect(() => () => flushPending(), [id]);

  // Size the canvas to the viewport (crisp on high-DPI screens) and keep it
  // in sync when the window is resized or a phone is rotated.
  const [viewport, setViewport] = useState({ w: 0, h: 0, dpr: 1 });
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      setViewport({ w, h, dpr });
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.ctrlKey && event.key === "z") {
        undo();
      } else if (event.ctrlKey && event.key === "y") {
        redo();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [undo, redo]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    context.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
    context.save();

    const roughCanvas = rough.canvas(canvas);

    elements.forEach((element) => {
      switch (element.type) {
        case TOOL_ITEMS.LINE:
        case TOOL_ITEMS.RECTANGLE:
        case TOOL_ITEMS.CIRCLE:
        case TOOL_ITEMS.ARROW:
          roughCanvas.draw(element.roughEle);
          break;
        case TOOL_ITEMS.BRUSH:
          context.fillStyle = element.stroke;
          context.fill(getBrushPath(element));
          context.restore();
          break;
        case TOOL_ITEMS.TEXT:
          context.textBaseline = "top";
          context.font = `${element.size}px Caveat`;
          context.fillStyle = element.stroke;
          context.fillText(element.text, element.x1, element.y1);
          context.restore();
          break;
        default:
          break; // skip unknown element types instead of crashing the board
      }
    });

    return () => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [elements, viewport]);


  useEffect(() => {
    const textarea = textAreaRef.current;
    if (toolActionType === TOOL_ACTION_TYPES.WRITING) {
      setTimeout(() => {
        textarea.focus();
      }, 0);
    }
  }, [toolActionType]);

  // console.log("Elements ",elements);

  const handleMouseDown = (event) => {
    if (!isAuthorized || isLoading) return;
    boardMouseDownHandler(event, toolboxState);
  };

  const handleMouseMove = (event) => {
    if (!isAuthorized || isLoading) return;
    boardMouseMoveHandler(event);
  };

  const handleMouseUp = () => {
    if (!isAuthorized || isLoading) return;
    boardMouseUpHandler();
  };

  return (
    <>
      {isLoading && isAuthorized && (
        <div className={classes.loadingPill} role="status">
          <span className={classes.spinner} /> Loading board…
        </div>
      )}
      {!isAuthorized && (
        <div className={classes.accessBanner} role="alert">
          <strong>View only.</strong> {accessMessage}
        </div>
      )}
      {toolActionType === TOOL_ACTION_TYPES.WRITING && elements.length > 0 && (
        <textarea
          type="text"
          ref={textAreaRef}
          className={classes.textElementBox}
          style={{
            top: elements[elements.length - 1].y1,
            left: elements[elements.length - 1].x1,
            fontSize: `${elements[elements.length - 1]?.size}px`,
            color: elements[elements.length - 1]?.stroke,
          }}
          onBlur={(event) => textAreaBlurHandler(event.target.value)}
        />
      )}
      <canvas
        ref={canvasRef}
        id="canvas"
        onPointerDown={handleMouseDown}
        onPointerMove={handleMouseMove}
        onPointerUp={handleMouseUp}
        onPointerCancel={handleMouseUp}
      />
    </>
  );
}

export default Board;
