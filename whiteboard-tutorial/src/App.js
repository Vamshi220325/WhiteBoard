import React, { useContext } from "react";
import {
  BrowserRouter as Router,
  Route,
  Routes,
  Navigate,
  useLocation,
  useParams,
} from "react-router-dom";
import Board from "./components/Board";
import Toolbar from "./components/Toolbar";
import Toolbox from "./components/Toolbox";
import Sidebar from "./components/Sidebar";
import Brand from "./components/Brand";
import Landing from "./components/Landing";
import Profile from "./components/Profile";
import UserMenu from "./components/UserMenu";
import UserProvider from "./store/UserProvider";
import BoardProvider from "./store/BoardProvider";
import ToolboxProvider from "./store/ToolboxProvider";
import boardContext from "./store/board-context";
import Login from "./components/Login";
import Register from "./components/Register";

function BoardPage() {
  const { id } = useParams(); // Get the dynamic id
  return (
    <ToolboxProvider>
      <div className="app-container">
        <Brand />
        <Toolbar />
        <Board id={id} />
        <Toolbox />
        <Sidebar />
        <UserMenu floating />
      </div>
    </ToolboxProvider>
  );
}

// The drawing board is only for signed-in users; everyone else is sent to log in
// and brought back to the board they asked for afterwards.
function RequireAuth({ children }) {
  const { isUserLoggedIn } = useContext(boardContext);
  const location = useLocation();
  if (!isUserLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}

// Old share links looked like /<canvasId>; keep them working.
function LegacyBoardRedirect() {
  const { id } = useParams();
  return <Navigate to={`/board/${id}`} replace />;
}

function App() {
  return (
    <BoardProvider>
      <UserProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/board/:id?"
            element={
              <RequireAuth>
                <BoardPage />
              </RequireAuth>
            }
          />
          <Route
            path="/profile"
            element={
              <RequireAuth>
                <Profile />
              </RequireAuth>
            }
          />
          <Route path="/:id" element={<LegacyBoardRedirect />} />
        </Routes>
      </Router>
      </UserProvider>
    </BoardProvider>
  );
}

export default App;
