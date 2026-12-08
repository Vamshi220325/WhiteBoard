
import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";

import rough from "roughjs";
import boardContext from "../../store/board-context";
import { TOOL_ACTION_TYPES, TOOL_ITEMS } from "../../constants";
import toolboxContext from "../../store/toolbox-context";
import socket from "../../utils/socket";

import classes from "./index.module.css";

import { getSvgPathFromStroke } from "../../utils/element";
import getStroke from "perfect-freehand";
import axios from "axios";
import { API_URL } from "../../utils/api";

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

  const [isAuthorized, setIsAuthorized] = useState(true);

  // Socket.IO connection and canvas room
  useEffect(() => {
    if (!id || !token) return;

    setIsAuthorized(true);

    const handleConnect = () => {
      console.log("Socket connected:", socket.id);

      socket.emit("joinCanvas", {
        canvasId: id
      });
    };

    const handleReceiveDrawingUpdate = (updatedElements) => {
      setElements(updatedElements);
    };

    const handleLoadCanvas = (initialElements) => {
      setElements(initialElements);
    };

    const handleUnauthorized = (data) => {
      console.log("Socket authorization failed:", data.message);

      setIsAuthorized(false);

      alert("Access Denied: You cannot edit this canvas.");
    };

    const handleConnectError = (error) => {
      console.error("Socket connection error:", error.message);
    };

    socket.on("connect", handleConnect);
    socket.on("receiveDrawingUpdate", handleReceiveDrawingUpdate);
    socket.on("loadCanvas", handleLoadCanvas);
    socket.on("unauthorized", handleUnauthorized);
    socket.on("connect_error", handleConnectError);

    // Always refresh the token before connecting
    socket.auth = {
      token: localStorage.getItem("whiteboard_user_token")
    };

    if (!socket.connected) {
      socket.connect();
    } else {
      handleConnect();
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("receiveDrawingUpdate", handleReceiveDrawingUpdate);
      socket.off("loadCanvas", handleLoadCanvas);
      socket.off("unauthorized", handleUnauthorized);
      socket.off("connect_error", handleConnectError);

      socket.disconnect();
    };
  }, [id, token, setElements]);

  // Load canvas data from backend
  useEffect(() => {
    const fetchCanvasData = async () => {
      if (!id || !token) return;

      try {
        const response = await axios.get(
          `${API_URL}/api/canvas/load/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        setCanvasId(id);
        setElements(response.data.elements || []);
        setHistory(response.data.elements || []);

      } catch (error) {
        console.error(
          "Error loading canvas:",
          error.response?.data || error.message
        );
      }
    };

    fetchCanvasData();

  }, [id, token, setCanvasId, setElements, setHistory]);

  // Initialize canvas dimensions
  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

  }, []);

  // Undo and redo keyboard shortcuts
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

  // Render canvas elements
  useLayoutEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const context = canvas.getContext("2d");

    context.clearRect(0, 0, canvas.width, canvas.height);

    const roughCanvas = rough.canvas(canvas);

    elements.forEach((element) => {
      switch (element.type) {
        case TOOL_ITEMS.LINE:
        case TOOL_ITEMS.RECTANGLE:
        case TOOL_ITEMS.CIRCLE:
        case TOOL_ITEMS.ARROW:
          roughCanvas.draw(element.roughEle);
          break;

        case TOOL_ITEMS.BRUSH: {
          context.fillStyle = element.stroke;

          const path = new Path2D(
            getSvgPathFromStroke(getStroke(element.points))
          );

          context.fill(path);
          break;
        }

        case TOOL_ITEMS.TEXT:
          context.textBaseline = "top";
          context.font = `${element.size}px Caveat`;
          context.fillStyle = element.stroke;
          context.fillText(element.text, element.x1, element.y1);
          break;

        default:
          break;
      }
    });

  }, [elements]);

  // Focus text area when writing
  useEffect(() => {
    const textarea = textAreaRef.current;

    if (toolActionType === TOOL_ACTION_TYPES.WRITING && textarea) {
      setTimeout(() => {
        textarea.focus();
      }, 0);
    }

  }, [toolActionType]);

  // Drawing handlers
  const handleMouseDown = (event) => {
    if (!isAuthorized) return;

    boardMouseDownHandler(event, toolboxState);
  };

  const handleMouseMove = (event) => {
    if (!isAuthorized) return;

    boardMouseMoveHandler(event);

    socket.emit("drawingUpdate", {
      canvasId: id,
      elements
    });
  };

  const handleMouseUp = () => {
    if (!isAuthorized) return;

    boardMouseUpHandler();

    socket.emit("drawingUpdate", {
      canvasId: id,
      elements
    });
  };

  return (
    <>
      {toolActionType === TOOL_ACTION_TYPES.WRITING &&
        elements.length > 0 && (
          <textarea
            ref={textAreaRef}
            className={classes.textElementBox}
            style={{
              top: elements[elements.length - 1].y1,
              left: elements[elements.length - 1].x1,
              fontSize: `${elements[elements.length - 1]?.size}px`,
              color: elements[elements.length - 1]?.stroke
            }}
            onBlur={(event) =>
              textAreaBlurHandler(event.target.value)
            }
          />
        )}

      <canvas
        ref={canvasRef}
        id="canvas"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      />
    </>
  );
}

export default Board;
