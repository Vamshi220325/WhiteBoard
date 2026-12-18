import React, { useContext, useState } from "react";

import cx from "classnames";
import { LuChevronDown, LuPalette } from "react-icons/lu";

import classes from "./index.module.css";
import {
  COLORS,
  FILL_TOOL_TYPES,
  SIZE_RANGES,
  SIZE_TOOL_TYPES,
  STROKE_TOOL_TYPES,
  TOOL_ITEMS,
} from "../../constants";
import toolboxContext from "../../store/toolbox-context";
import boardContext from "../../store/board-context";

const TOOL_LABELS = {
  [TOOL_ITEMS.BRUSH]: "Brush",
  [TOOL_ITEMS.LINE]: "Line",
  [TOOL_ITEMS.RECTANGLE]: "Rectangle",
  [TOOL_ITEMS.CIRCLE]: "Circle",
  [TOOL_ITEMS.ARROW]: "Arrow",
  [TOOL_ITEMS.TEXT]: "Text",
};

const isSmallScreen = () =>
  typeof window !== "undefined" && window.innerWidth < 768;

const Toolbox = () => {
  const { activeToolItem } = useContext(boardContext);
  const { toolboxState, changeStroke, changeFill, changeSize } =
    useContext(toolboxContext);
  const [open, setOpen] = useState(() => !isSmallScreen());

  const strokeColor = toolboxState[activeToolItem]?.stroke;
  const fillColor = toolboxState[activeToolItem]?.fill;
  const size = toolboxState[activeToolItem]?.size;

  const hasOptions =
    STROKE_TOOL_TYPES.includes(activeToolItem) ||
    FILL_TOOL_TYPES.includes(activeToolItem) ||
    SIZE_TOOL_TYPES.includes(activeToolItem);

  if (!hasOptions) return null;

  const isText = activeToolItem === TOOL_ITEMS.TEXT;
  const isBrush = activeToolItem === TOOL_ITEMS.BRUSH;
  const [sizeMin, sizeMax] = SIZE_RANGES[activeToolItem] || SIZE_RANGES.DEFAULT;
  const sizePct = ((Number(size) - sizeMin) / (sizeMax - sizeMin)) * 100;

  return (
    <div className={cx("glass", classes.container, { [classes.collapsed]: !open })}>
      <button
        type="button"
        className={classes.header}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span className={classes.headerIcon}>
          <LuPalette />
        </span>
        <span className={classes.headerText}>
          <span className={classes.headerTitle}>Style</span>
          <span className={classes.headerSub}>{TOOL_LABELS[activeToolItem]}</span>
        </span>
        <span
          className={classes.swatchPreview}
          style={{ backgroundColor: strokeColor }}
          aria-hidden="true"
        />
        <LuChevronDown className={classes.chevron} />
      </button>

      <div className={classes.body}>
        {STROKE_TOOL_TYPES.includes(activeToolItem) && (
          <div className={classes.selectOptionContainer}>
            <div className={classes.toolBoxLabel}>Stroke</div>
            <div className={classes.colorsContainer}>
              <label className={classes.colorPicker} title="Custom colour">
                <input
                  type="color"
                  value={strokeColor}
                  onChange={(e) => changeStroke(activeToolItem, e.target.value)}
                />
                <span style={{ backgroundColor: strokeColor }} />
              </label>
              {Object.keys(COLORS).map((k) => (
                <button
                  type="button"
                  key={k}
                  aria-label={`Stroke ${k.toLowerCase()}`}
                  className={cx(classes.colorBox, {
                    [classes.activeColorBox]: strokeColor === COLORS[k],
                  })}
                  style={{ backgroundColor: COLORS[k] }}
                  onClick={() => changeStroke(activeToolItem, COLORS[k])}
                />
              ))}
            </div>
          </div>
        )}
        {FILL_TOOL_TYPES.includes(activeToolItem) && (
          <div className={classes.selectOptionContainer}>
            <div className={classes.toolBoxLabel}>Fill</div>
            <div className={classes.colorsContainer}>
              {fillColor === null ? (
                <button
                  type="button"
                  aria-label="Enable fill"
                  className={cx(classes.colorPicker, classes.noFillColorBox)}
                  onClick={() => changeFill(activeToolItem, COLORS.BLACK)}
                />
              ) : (
                <label className={classes.colorPicker} title="Custom colour">
                  <input
                    type="color"
                    value={fillColor}
                    onChange={(e) => changeFill(activeToolItem, e.target.value)}
                  />
                  <span style={{ backgroundColor: fillColor }} />
                </label>
              )}
              <button
                type="button"
                aria-label="No fill"
                className={cx(classes.colorBox, classes.noFillColorBox, {
                  [classes.activeColorBox]: fillColor === null,
                })}
                onClick={() => changeFill(activeToolItem, null)}
              />
              {Object.keys(COLORS).map((k) => (
                <button
                  type="button"
                  key={k}
                  aria-label={`Fill ${k.toLowerCase()}`}
                  className={cx(classes.colorBox, {
                    [classes.activeColorBox]: fillColor === COLORS[k],
                  })}
                  style={{ backgroundColor: COLORS[k] }}
                  onClick={() => changeFill(activeToolItem, COLORS[k])}
                />
              ))}
            </div>
          </div>
        )}
        {SIZE_TOOL_TYPES.includes(activeToolItem) && (
          <div className={classes.selectOptionContainer}>
            <div className={classes.toolBoxLabel}>
              {isText ? "Font size" : isBrush ? "Brush size" : "Stroke width"}
              <span className={classes.sizeValue}>
                {size}
                {isText || isBrush ? "px" : ""}
              </span>
            </div>
            <input
              className={classes.range}
              type="range"
              min={sizeMin}
              max={sizeMax}
              step={1}
              value={size}
              style={{ "--pct": `${sizePct}%` }}
              onChange={(event) => changeSize(activeToolItem, event.target.value)}
            ></input>
            {isBrush && (
              <div className={classes.brushPreview} aria-hidden="true">
                <span
                  style={{
                    width: `${size}px`,
                    height: `${size}px`,
                    backgroundColor: strokeColor,
                  }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Toolbox;
