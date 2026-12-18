import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import './index.min.css';
import { useNavigate } from 'react-router-dom';
import boardContext from '../../store/board-context';
import { useParams } from 'react-router-dom';
import {
  LuPanelRight,
  LuX,
  LuPlus,
  LuTrash2,
  LuShare2,
  LuLogIn,
  LuLogOut,
  LuLayoutGrid,
  LuMail,
  LuUsers,
  LuPencil,
} from 'react-icons/lu';
import userContext from '../../store/user-context';
import { displayName } from '../UserMenu/Avatar';
import { API_URL } from "../../config";

const formatDate = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const Sidebar = () => {
  const [canvases, setCanvases] = useState([]);
  const token = localStorage.getItem('whiteboard_user_token');
  const { canvasId, setCanvasId, isUserLoggedIn } = useContext(boardContext);
  const { user, logout } = useContext(userContext);
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [open, setOpen] = useState(() => window.innerWidth >= 1280);

  const { id } = useParams();

  useEffect(() => {
    if (isUserLoggedIn) {
      fetchCanvases();
    }
    // Load the list once per login, not on every render (fetchCanvases is
    // recreated each render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUserLoggedIn]);

  // Close the drawer with Escape
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const fetchCanvases = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/canvas/list`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCanvases(response.data);
      console.log(response.data)

      if (response.data.length === 0) {
        const newCanvas = await handleCreateCanvas();
        if (newCanvas) {
          setCanvasId(newCanvas._id);
          handleCanvasClick(newCanvas._id);
        }
      } else if (!canvasId && response.data.length > 0) {
        if(!id){
          setCanvasId(response.data[0]._id);
          handleCanvasClick(response.data[0]._id);
        }
      }
    } catch (error) {
      console.error('Error fetching canvases:', error);
    }
  };

  const handleCreateCanvas = async () => {
    try {
      const response = await axios.post(`${API_URL}/api/canvas/create`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(response.data)
      fetchCanvases();
      setCanvasId(response.data.canvasId);
      handleCanvasClick(response.data.canvasId);
    } catch (error) {
      console.error('Error creating canvas:', error);
      return null;
    }
  };

  const handleDeleteCanvas = async (id) => {
    try {
      await axios.delete(`${API_URL}/api/canvas/delete/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchCanvases();
      // Only move away if the open board was deleted, and never onto the deleted one
      // (the old code jumped to canvases[0], which could be the board just removed).
      if (id === canvasId) {
        const next = canvases.find((c) => c._id !== id);
        if (next) {
          setCanvasId(next._id);
          handleCanvasClick(next._id);
        }
      }
    } catch (error) {
      console.error('Error deleting canvas:', error);
    }
  };

  const handleCanvasClick = async (id) => {
    navigate(`/board/${id}`);
    // On small screens, get the drawer out of the way once a board is picked
    if (window.innerWidth < 768) setOpen(false);
  };

  const handleLogout = () => {
    setCanvases([]);
    logout();
    navigate('/');
  };

  const boardLabel = (canvas, i) => canvas.title || `Board ${i + 1}`;
  const ownerOf = (canvas) => (canvas.owner && typeof canvas.owner === 'object' ? canvas.owner : null);
  const isMine = (canvas) => {
    const owner = ownerOf(canvas);
    return !owner || !user || String(owner._id) === String(user._id);
  };

  const startRename = (canvas, i) => {
    setEditingId(canvas._id);
    setDraftTitle(boardLabel(canvas, i));
  };

  const saveRename = async (canvas) => {
    const title = draftTitle.trim();
    setEditingId(null);
    if (title === (canvas.title || '')) return;
    setCanvases((list) => list.map((c) => (c._id === canvas._id ? { ...c, title } : c)));
    try {
      await axios.put(`${API_URL}/api/canvas/rename/${canvas._id}`, { title }, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (error) {
      console.error('Error renaming canvas:', error);
      fetchCanvases();
    }
  };

  const handleLogin = () => {
    navigate('/login');
  };

  const handleShare = async () => {
    if (!email.trim()) {
      setError("Please enter an email.");
      return;
    }

    try {
      setError(""); // Clear previous errors
      setSuccess(""); // Clear previous success message

      const response = await axios.put(
        `${API_URL}/api/canvas/share/${canvasId}`,
        { email },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setSuccess(response.data.message);
      setTimeout(() => {
        setSuccess("");
      }, 5000);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to share canvas.");
      setTimeout(() => {
        setError("");
      }, 5000);
    }
  };

  return (
    <>
      <button
        type="button"
        className={`glass sidebar-toggle ${open ? 'is-hidden' : ''}`}
        onClick={() => setOpen(true)}
        aria-label="Open boards panel"
      >
        <LuPanelRight />
        <span className="sidebar-toggle-label">Boards</span>
        {canvases.length > 0 && <span className="sidebar-toggle-count">{canvases.length}</span>}
      </button>

      <div
        className={`sidebar-backdrop ${open ? 'open' : ''}`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <aside className={`glass sidebar ${open ? 'open' : ''}`} aria-hidden={!open}>
        <header className="sidebar-header">
          <div>
            <h2 className="sidebar-title">Your boards</h2>
            <p className="sidebar-subtitle">
              {isUserLoggedIn ? `${canvases.length} board${canvases.length === 1 ? '' : 's'}` : 'Sign in to save & share'}
            </p>
          </div>
          <button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="Close boards panel">
            <LuX />
          </button>
        </header>

        <button
          className="create-button"
          onClick={handleCreateCanvas}
          disabled={!isUserLoggedIn}
        >
          <LuPlus /> New board
        </button>

        <ul className="canvas-list">
          {canvases.map((canvas, i) => (
            <li
              key={canvas._id}
              className={`canvas-item ${canvas._id === canvasId ? 'selected' : ''}`}
              style={{ animationDelay: `${Math.min(i, 10) * 35}ms` }}
            >
              {editingId === canvas._id ? (
                <div className="canvas-name">
                  <span className="canvas-thumb" aria-hidden="true">
                    <LuPencil />
                  </span>
                  <input
                    className="canvas-rename"
                    value={draftTitle}
                    maxLength={60}
                    autoFocus
                    aria-label="Board name"
                    onChange={(e) => setDraftTitle(e.target.value)}
                    onBlur={() => saveRename(canvas)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur();
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                  />
                </div>
              ) : (
              <button
                type="button"
                className="canvas-name"
                onClick={() => handleCanvasClick(canvas._id)}
                onDoubleClick={() => startRename(canvas, i)}
                title={`${boardLabel(canvas, i)} (double-click to rename)`}
              >
                <span className="canvas-thumb" aria-hidden="true">
                  <LuLayoutGrid />
                </span>
                <span className="canvas-meta">
                  <span className="canvas-label">{boardLabel(canvas, i)}</span>
                  <span className="canvas-sub">
                    {isMine(canvas)
                      ? `#${canvas._id.slice(-6)}`
                      : `Shared by ${displayName(ownerOf(canvas))}`}
                    {formatDate(canvas.createdAt) && ` · ${formatDate(canvas.createdAt)}`}
                  </span>
                </span>
                {canvas.shared?.length > 0 && (
                  <span className="canvas-shared" title={`Shared with ${canvas.shared.length}`}>
                    <LuUsers /> {canvas.shared.length}
                  </span>
                )}
              </button>
              )}
              {editingId !== canvas._id && (
                <button
                  type="button"
                  className="delete-button"
                  onClick={() => startRename(canvas, i)}
                  aria-label={`Rename ${boardLabel(canvas, i)}`}
                  title="Rename board"
                >
                  <LuPencil />
                </button>
              )}
              {isMine(canvas) && editingId !== canvas._id && (
                <button
                  type="button"
                  className="delete-button is-danger"
                  onClick={() => handleDeleteCanvas(canvas._id)}
                  aria-label={`Delete ${boardLabel(canvas, i)}`}
                  title="Delete board"
                >
                  <LuTrash2 />
                </button>
              )}
            </li>
          ))}
          {isUserLoggedIn && canvases.length === 0 && (
            <li className="canvas-empty">Loading your boards…</li>
          )}
          {!isUserLoggedIn && (
            <li className="canvas-empty">
              You're sketching as a guest. Log in to keep your boards and collaborate live.
            </li>
          )}
        </ul>

        <div className="sidebar-footer">
          <div className="share-container">
            <div className="share-heading">
              <LuShare2 /> Invite to this board
            </div>
            <div className="share-row">
              <div className="share-input">
                <LuMail />
                <input
                  type="email"
                  placeholder="teammate@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && isUserLoggedIn) handleShare();
                  }}
                />
              </div>
              <button className="share-button" onClick={handleShare} disabled={!isUserLoggedIn}>
                Share
              </button>
            </div>
            {error && <p className="error-message">{error}</p>}
            {success && <p className="success-message">{success}</p>}
          </div>

          {isUserLoggedIn ? (
            <button className="auth-button logout-button" onClick={handleLogout}>
              <LuLogOut /> Logout
            </button>
          ) : (
            <button className="auth-button login-button" onClick={handleLogin}>
              <LuLogIn /> Login
            </button>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
