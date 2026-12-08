
import React, {
  useState,
  useEffect,
  useContext,
  useCallback,
} from 'react';
import axios from 'axios';
import './index.min.css';
import { useNavigate, useParams } from 'react-router-dom';
import boardContext from '../../store/board-context';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Sidebar = () => {
  const [canvases, setCanvases] = useState([]);
  const token = localStorage.getItem('whiteboard_user_token');

  const {
    canvasId,
    setCanvasId,
    isUserLoggedIn,
    setUserLoginStatus,
  } = useContext(boardContext);

  const navigate = useNavigate();
  const { id } = useParams();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleCanvasClick = useCallback((id) => {
  navigate(`/${id}`);
}, [navigate]);

  // Fetch canvases
  const fetchCanvases = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/canvas/list`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      let canvasList = response.data;

      // If the user has no canvases, create the first one
      if (canvasList.length === 0) {
        const createResponse = await axios.post(
          `${API_URL}/api/canvas/create`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const newCanvasId = createResponse.data.canvasId;

        setCanvasId(newCanvasId);
        handleCanvasClick(newCanvasId);

        // Refresh the list after creating
        const refreshedResponse = await axios.get(
          `${API_URL}/api/canvas/list`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        canvasList = refreshedResponse.data;
      } else if (!canvasId && !id) {
        // Select the first canvas if none is selected
        setCanvasId(canvasList[0]._id);
        handleCanvasClick(canvasList[0]._id);
      }

      setCanvases(canvasList);
    } catch (error) {
      console.error('Error fetching canvases:', error);
    }
 }, [token, canvasId, id, setCanvasId, handleCanvasClick]);

  // Fetch canvases when the user logs in
  useEffect(() => {
    if (isUserLoggedIn && token) {
      fetchCanvases();
    }
  }, [isUserLoggedIn, token, fetchCanvases]);

  // Create a new canvas
  const handleCreateCanvas = async () => {
    try {
      const response = await axios.post(
        `${API_URL}/api/canvas/create`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const newCanvasId = response.data.canvasId;

      setCanvasId(newCanvasId);
      handleCanvasClick(newCanvasId);

      await fetchCanvases();
    } catch (error) {
      console.error('Error creating canvas:', error);
    }
  };

  // Delete a canvas
  const handleDeleteCanvas = async (id) => {
    try {
      await axios.delete(`${API_URL}/api/canvas/delete/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const remainingCanvases = canvases.filter(
        (canvas) => canvas._id !== id
      );

      setCanvases(remainingCanvases);

      if (remainingCanvases.length > 0) {
        setCanvasId(remainingCanvases[0]._id);
        handleCanvasClick(remainingCanvases[0]._id);
      } else {
        setCanvasId(null);
        navigate('/');
        await fetchCanvases();
      }
    } catch (error) {
      console.error('Error deleting canvas:', error);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem('whiteboard_user_token');
    setCanvases([]);
    setUserLoginStatus(false);
    navigate('/');
  };

  // Login
  const handleLogin = () => {
    navigate('/login');
  };

  // Share canvas
  const handleShare = async () => {
    if (!email.trim()) {
      setError('Please enter an email.');
      return;
    }

    try {
      setError('');
      setSuccess('');

      const response = await axios.put(
        `${API_URL}/api/canvas/share/${canvasId}`,
        { email },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setSuccess(response.data.message);
      setEmail('');

      setTimeout(() => {
        setSuccess('');
      }, 5000);
    } catch (err) {
      setError(
        err.response?.data?.error || 'Failed to share canvas.'
      );

      setTimeout(() => {
        setError('');
      }, 5000);
    }
  };

  return (
    <div className="sidebar">
      <button
        className="create-button"
        onClick={handleCreateCanvas}
        disabled={!isUserLoggedIn}
      >
        + Create New Canvas
      </button>

      <ul className="canvas-list">
        {canvases.map((canvas) => (
          <li
            key={canvas._id}
            className={`canvas-item ${
              canvas._id === canvasId ? 'selected' : ''
            }`}
          >
            <span
              className="canvas-name"
              onClick={() => handleCanvasClick(canvas._id)}
            >
              {canvas._id}
            </span>

            <button
              className="delete-button"
              onClick={() => handleDeleteCanvas(canvas._id)}
            >
              del
            </button>
          </li>
        ))}
      </ul>

      <div className="share-container">
        <input
          type="email"
          placeholder="Enter the email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <button
          className="share-button"
          onClick={handleShare}
          disabled={!isUserLoggedIn || !canvasId}
        >
          Share
        </button>

        {error && <p className="error-message">{error}</p>}
        {success && <p className="success-message">{success}</p>}
      </div>

      {isUserLoggedIn ? (
        <button
          className="auth-button logout-button"
          onClick={handleLogout}
        >
          Logout
        </button>
      ) : (
        <button
          className="auth-button login-button"
          onClick={handleLogin}
        >
          Login
        </button>
      )}
    </div>
  );
};

export default Sidebar;
