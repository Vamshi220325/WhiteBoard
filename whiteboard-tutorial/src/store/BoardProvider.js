import React, { useCallback, useReducer, useEffect } from "react";
import boardContext from "./board-context";
import { BOARD_ACTIONS, TOOL_ACTION_TYPES, TOOL_ITEMS } from "../constants";
import {
  createElement,
  isPointNearElement,
} from "../utils/element";
import { updateCanvas, fetchInitialCanvasElements } from "../utils/api";

const canvasId = "67a66a7c2475972d34655e4d";

const boardReducer = (state, action) => {
  switch (action.type) {
    case BOARD_ACTIONS.CHANGE_TOOL: {
      return {
        ...state,
        activeToolItem: action.payload.tool,
      };
    }
    case BOARD_ACTIONS.CHANGE_ACTION_TYPE:
      return {
        ...state,
        toolActionType: action.payload.actionType,
      };
    case BOARD_ACTIONS.DRAW_DOWN: {
      const { clientX, clientY, stroke, fill, size } = action.payload;
      const newElement = createElement(
        state.elements.length,
        clientX,
        clientY,
        clientX,
        clientY,
        { type: state.activeToolItem, stroke, fill, size }
      );
      // Stable unique id, so a stroke can be recognised when it comes back from the server.
      newElement.uid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      const prevElements = state.elements;
      return {
        ...state,
        toolActionType:
          state.activeToolItem === TOOL_ITEMS.TEXT
            ? TOOL_ACTION_TYPES.WRITING
            : TOOL_ACTION_TYPES.DRAWING,
        elements: [...prevElements, newElement],
      };
    }
    case BOARD_ACTIONS.DRAW_MOVE: {
      const { clientX, clientY } = action.payload;
      const newElements = [...state.elements];
      const index = state.elements.length - 1;
      if (index < 0) return state;
      const { type } = newElements[index];
      switch (type) {
        case TOOL_ITEMS.LINE:
        case TOOL_ITEMS.RECTANGLE:
        case TOOL_ITEMS.CIRCLE:
        case TOOL_ITEMS.ARROW:
          const { x1, y1, stroke, fill, size } = newElements[index];
          const newElement = createElement(index, x1, y1, clientX, clientY, {
            type: state.activeToolItem,
            stroke,
            fill,
            size,
          });
          newElement.uid = newElements[index].uid;
          newElements[index] = newElement;
          return {
            ...state,
            elements: newElements,
          };
        case TOOL_ITEMS.BRUSH:
          // New object instead of mutating the one shared with undo history.
          newElements[index] = {
            ...newElements[index],
            points: [...newElements[index].points, { x: clientX, y: clientY }],
          };
          // newElements[index].path = new Path2D(
          //   getSvgPathFromStroke(getStroke(newElements[index].points))
          // );
          return {
            ...state,
            elements: newElements,
          };
        default:
          return state;
      }
    }
    case BOARD_ACTIONS.DRAW_UP: {
      const elementsCopy = [...state.elements];
      const newHistory = state.history.slice(0, state.index + 1);
      newHistory.push(elementsCopy);
      // updateCanvas(state.canvasId, elementsCopy);
      // if (state.isUserLoggedIn) {
      //   updateCanvas(state.canvasId, elementsCopy);
      // }

      return {
        ...state,
        history: newHistory,
        index: state.index + 1,
      };
    }
    case BOARD_ACTIONS.ERASE: {
      const { clientX, clientY } = action.payload;
      let newElements = [...state.elements];
      newElements = newElements.filter((element) => {
        return !isPointNearElement(element, clientX, clientY);
      });
      const newHistory = state.history.slice(0, state.index + 1);
      newHistory.push(newElements);
      // updateCanvas(state.canvasId, newElements);
      // if (state.isUserLoggedIn) {
      //   updateCanvas(state.canvasId, newElements);
      // }
      return {
        ...state,
        elements: newElements,
        history: newHistory,
        index: state.index + 1,
      };
    }
    case BOARD_ACTIONS.CHANGE_TEXT: {
      const index = state.elements.length - 1;
      if (index < 0) return { ...state, toolActionType: TOOL_ACTION_TYPES.NONE };
      const newElements = [...state.elements];
      newElements[index] = { ...newElements[index], text: action.payload.text };
      const newHistory = state.history.slice(0, state.index + 1);
      newHistory.push(newElements);
      // updateCanvas(state.canvasId, newElements);
      // if (state.isUserLoggedIn) {
      //   updateCanvas(state.canvasId, newElements);
      // }
      return {
        ...state,
        toolActionType: TOOL_ACTION_TYPES.NONE,
        elements: newElements,
        history: newHistory,
        index: state.index + 1,
      };
    }
    case BOARD_ACTIONS.UNDO: {
      if (state.index <= 0) return state;
      console.log("undo testing ",state.history)
      // updateCanvas(state.canvasId, state.history[state.index - 1]);
      // if (state.isUserLoggedIn) {
      //   updateCanvas(state.canvasId, state.history[state.index - 1]);
      // }
      return {
        ...state,
        elements: state.history[state.index - 1],
        index: state.index - 1,
      };
    }
    case BOARD_ACTIONS.REDO: {
      if (state.index >= state.history.length - 1) return state;
      // updateCanvas(state.canvasId, state.history[state.index + 1]);
      // if (state.isUserLoggedIn) {
      //   updateCanvas(state.canvasId, state.history[state.index + 1]);
      // }
      return {
        ...state,
        elements: state.history[state.index + 1],
        index: state.index + 1,
      };
    }
    case BOARD_ACTIONS.SET_INITIAL_ELEMENTS: {
      return {
        ...state,
        elements: action.payload.elements,
        history: [action.payload.elements], 
      };
    }
    case BOARD_ACTIONS.SET_CANVAS_ID:
      return {
        ...state,
        canvasId: action.payload.canvasId,
      };
    case BOARD_ACTIONS.SET_CANVAS_ELEMENTS: {
      const incoming = action.payload.elements;
      // A collaborator's update arriving mid-stroke used to replace the board under the
      // pointer, so the next move extended someone else's element. Keep the stroke (or
      // text box) in progress on top of the incoming board instead.
      const busy =
        state.toolActionType === TOOL_ACTION_TYPES.DRAWING ||
        state.toolActionType === TOOL_ACTION_TYPES.WRITING;
      const active = busy ? state.elements[state.elements.length - 1] : null;
      if (!active) {
        return { ...state, elements: incoming };
      }
      const others = active.uid ? incoming.filter((el) => el.uid !== active.uid) : incoming;
      return { ...state, elements: [...others, active] };
    }

    case BOARD_ACTIONS.RESET_BOARD:
      return {
        ...state,
        toolActionType: TOOL_ACTION_TYPES.NONE,
        elements: [],
        history: [[]],
        index: 0,
      };

    case BOARD_ACTIONS.SET_HISTORY:
      return {
        ...state,
        history: [action.payload.elements],
        // Reset the cursor too; leaving the old index here made undo read past the
        // end of the new history (elements became undefined and the board broke).
        index: 0,
      };

    case BOARD_ACTIONS.SET_USER_LOGIN_STATUS:
      return {
        ...state,
        isUserLoggedIn: action.payload.isUserLoggedIn,
      };
        default:
      return state;
  }
};

const isUserLoggedIn = !!localStorage.getItem("whiteboard_user_token");

const initialBoardState = {
  activeToolItem: TOOL_ITEMS.BRUSH,
  toolActionType: TOOL_ACTION_TYPES.NONE,
  elements: [],
  history: [[]],
  index: 0,
  canvasId: "",
  isUserLoggedIn: isUserLoggedIn,
};


const BoardProvider = ({ children }) => {
  const [boardState, dispatchBoardAction] = useReducer(
    boardReducer,
    initialBoardState
  );

  // Fetch elements from the database on component mount
  // useEffect(() => {
  //   // Move the API call to utils/api.js
  //   fetchInitialCanvasElements(boardState.canvasId)
  //     .then((elements) => {
  //       dispatchBoardAction({
  //         type: BOARD_ACTIONS.SET_INITIAL_ELEMENTS,
  //         payload: { elements },
  //       });
  //     })
  //     .catch((error) => {
  //       console.error("Error fetching initial canvas elements:", error);
  //       // Optionally handle the error, e.g., set a default state or display an error message
  //     });
  // }, []); // Empty dependency array ensures this runs only once on mount

  const changeToolHandler = (tool) => {
    dispatchBoardAction({
      type: BOARD_ACTIONS.CHANGE_TOOL,
      payload: {
        tool,
      },
    });
  };

  const boardMouseDownHandler = (event, toolboxState) => {
    if (boardState.toolActionType === TOOL_ACTION_TYPES.WRITING) return;
    const { clientX, clientY } = event;
    if (boardState.activeToolItem === TOOL_ITEMS.ERASER) {
      dispatchBoardAction({
        type: BOARD_ACTIONS.CHANGE_ACTION_TYPE,
        payload: {
          actionType: TOOL_ACTION_TYPES.ERASING,
        },
      });
      return;
    }
    dispatchBoardAction({
      type: BOARD_ACTIONS.DRAW_DOWN,
      payload: {
        clientX,
        clientY,
        stroke: toolboxState[boardState.activeToolItem]?.stroke,
        fill: toolboxState[boardState.activeToolItem]?.fill,
        size: toolboxState[boardState.activeToolItem]?.size,
      },
    });
  };

  const boardMouseMoveHandler = (event) => {
    if (boardState.toolActionType === TOOL_ACTION_TYPES.WRITING) return;
    const { clientX, clientY } = event;
    if (boardState.toolActionType === TOOL_ACTION_TYPES.DRAWING) {
      dispatchBoardAction({
        type: BOARD_ACTIONS.DRAW_MOVE,
        payload: {
          clientX,
          clientY,
        },
      });
    } else if (boardState.toolActionType === TOOL_ACTION_TYPES.ERASING) {
      dispatchBoardAction({
        type: BOARD_ACTIONS.ERASE,
        payload: {
          clientX,
          clientY,
        },
      });
    }
  };

  const boardMouseUpHandler = () => {
    if (boardState.toolActionType === TOOL_ACTION_TYPES.WRITING) return;
    if (boardState.toolActionType === TOOL_ACTION_TYPES.DRAWING) {
      dispatchBoardAction({
        type: BOARD_ACTIONS.DRAW_UP,
      });
    }
    dispatchBoardAction({
      type: BOARD_ACTIONS.CHANGE_ACTION_TYPE,
      payload: {
        actionType: TOOL_ACTION_TYPES.NONE,
      },
    });
  };

  const textAreaBlurHandler = (text) => {
    dispatchBoardAction({
      type: BOARD_ACTIONS.CHANGE_TEXT,
      payload: {
        text,
      },
    });
  };

  const boardUndoHandler = useCallback(() => {
    dispatchBoardAction({
      type: BOARD_ACTIONS.UNDO,
    });
  }, []);

  const boardRedoHandler = useCallback(() => {
    dispatchBoardAction({
      type: BOARD_ACTIONS.REDO,
    });
  }, []);

  const setCanvasId = (canvasId) => {
    dispatchBoardAction({
      type: BOARD_ACTIONS.SET_CANVAS_ID,
      payload: {
        canvasId,
      },
    });
  };

  const setElements = (elements) => {
    dispatchBoardAction({
      type: BOARD_ACTIONS.SET_CANVAS_ELEMENTS,
      payload: {
        elements,
      },
    });
  };
    // console.log("hello canvas")
  const setHistory = (elements) => {
    dispatchBoardAction({
      type: BOARD_ACTIONS.SET_HISTORY,
      payload: {
        elements,
      },
    });
  };  

  // Clear everything from the previous board before another one loads.
  const resetBoard = useCallback(() => {
    dispatchBoardAction({ type: BOARD_ACTIONS.RESET_BOARD });
  }, []);

  const setUserLoginStatus = (isUserLoggedIn) => {
    dispatchBoardAction({
      type: BOARD_ACTIONS.SET_USER_LOGIN_STATUS,
      payload: {
        isUserLoggedIn,
      },
    })
  }

  const boardContextValue = {
    activeToolItem: boardState.activeToolItem,
    elements: boardState.elements,
    toolActionType: boardState.toolActionType,
    canvasId: boardState.canvasId,
    isUserLoggedIn: boardState.isUserLoggedIn,
    changeToolHandler,
    boardMouseDownHandler,
    boardMouseMoveHandler,
    boardMouseUpHandler,
    textAreaBlurHandler,
    undo: boardUndoHandler,
    redo: boardRedoHandler,
    setCanvasId, 
    setElements,
    setHistory,
    setUserLoginStatus,
    resetBoard,
  };

  return (
    <boardContext.Provider value={boardContextValue}>
      {children}
    </boardContext.Provider>
  );
};

export default BoardProvider;
