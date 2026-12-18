import React, { useContext, useEffect } from "react";
import classes from "./index.module.css";

import cx from "classnames";
import {
  LuPencil,
  LuSquare,
  LuCircle,
  LuMoveUpRight,
  LuEraser,
  LuType,
  LuUndo2,
  LuRedo2,
  LuDownload,
} from "react-icons/lu";
import { TOOL_ITEMS } from "../../constants";
import boardContext from "../../store/board-context";

// Lucide has no diagonal line glyph, so draw one in the same style.
const LineIcon = (props) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" {...props}>
    <line x1="5" y1="19" x2="19" y2="5" />
  </svg>
);

const TOOLS = [
  { id: TOOL_ITEMS.BRUSH, label: "Brush", key: "B", Icon: LuPencil },
  { id: TOOL_ITEMS.LINE, label: "Line", key: "L", Icon: LineIcon },
  { id: TOOL_ITEMS.RECTANGLE, label: "Rectangle", key: "R", Icon: LuSquare },
  { id: TOOL_ITEMS.CIRCLE, label: "Circle", key: "C", Icon: LuCircle },
  { id: TOOL_ITEMS.ARROW, label: "Arrow", key: "A", Icon: LuMoveUpRight },
  { id: TOOL_ITEMS.ERASER, label: "Eraser", key: "E", Icon: LuEraser },
  { id: TOOL_ITEMS.TEXT, label: "Text", key: "T", Icon: LuType },
];

const isTypingTarget = (el) =>
  el &&
  (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);

const Toolbar = () => {
  const { activeToolItem, changeToolHandler, undo, redo } =
    useContext(boardContext);

  // Single-letter shortcuts for tools (ignored while typing)
  useEffect(() => {
    const onKey = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(document.activeElement)) return;
      const tool = TOOLS.find((t) => t.key === event.key.toUpperCase());
      if (tool) changeToolHandler(tool.id);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [changeToolHandler]);

  const handleDownloadClick = () => {
    const canvas = document.getElementById("canvas");
    const data = canvas.toDataURL("image/png");
    const anchor = document.createElement("a");
    anchor.href = data;
    anchor.download = "board.png";
    anchor.click();
  };

  return (
    <div className={cx("glass", classes.container)} role="toolbar" aria-label="Drawing tools">
      <div className={classes.group}>
        {TOOLS.map(({ id, label, key, Icon }) => (
          <button
            key={id}
            type="button"
            className={cx(classes.toolItem, {
              [classes.active]: activeToolItem === id,
            })}
            onClick={() => changeToolHandler(id)}
            aria-label={label}
            aria-pressed={activeToolItem === id}
            data-tip={`${label} · ${key}`}
          >
            <Icon />
            <span className={classes.hotkey}>{key}</span>
          </button>
        ))}
      </div>
      <span className={classes.divider} aria-hidden="true" />
      <div className={classes.group}>
        <button type="button" className={classes.toolItem} onClick={undo} aria-label="Undo" data-tip="Undo · Ctrl+Z">
          <LuUndo2 />
        </button>
        <button type="button" className={classes.toolItem} onClick={redo} aria-label="Redo" data-tip="Redo · Ctrl+Y">
          <LuRedo2 />
        </button>
        <button
          type="button"
          className={cx(classes.toolItem, classes.download)}
          onClick={handleDownloadClick}
          aria-label="Download as PNG"
          data-tip="Export PNG"
        >
          <LuDownload />
        </button>
      </div>
    </div>
  );
};

export default Toolbar;
