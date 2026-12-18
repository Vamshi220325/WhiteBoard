import React, { useContext, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LuUser, LuLayoutGrid, LuHome, LuLogOut, LuChevronDown } from "react-icons/lu";
import userContext from "../../store/user-context";
import Avatar, { displayName } from "./Avatar";
import "./index.css";

// Avatar button that opens an account menu. `floating` pins it to the top-right of
// the board; otherwise it sits inline in a page's nav bar.
const UserMenu = ({ floating = false }) => {
  const { user, logout } = useContext(userContext);
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleLogout = () => {
    setOpen(false);
    logout();
    navigate("/");
  };

  return (
    <div ref={rootRef} className={`user-menu ${floating ? "is-floating" : ""}`}>
      <button
        type="button"
        className={`user-menu-trigger ${floating ? "glass" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <Avatar user={user} size={32} />
        {!floating && <span className="user-menu-name">{user ? displayName(user) : "…"}</span>}
        {!floating && <LuChevronDown className="user-menu-chevron" />}
      </button>

      {open && (
        <div className="user-menu-panel" role="menu">
          <div className="user-menu-head">
            <Avatar user={user} size={44} />
            <div className="user-menu-id">
              <strong>{user ? displayName(user) : "Loading…"}</strong>
              <span>{user?.email}</span>
            </div>
          </div>
          {user?.stats && (
            <div className="user-menu-stats">
              <span>
                <b>{user.stats.boardsOwned}</b> boards
              </span>
              <span>
                <b>{user.stats.boardsSharedWithMe}</b> shared with you
              </span>
            </div>
          )}
          <nav className="user-menu-links">
            <Link role="menuitem" to="/profile" onClick={() => setOpen(false)}>
              <LuUser /> Profile & settings
            </Link>
            <Link role="menuitem" to="/board" onClick={() => setOpen(false)}>
              <LuLayoutGrid /> My boards
            </Link>
            <Link role="menuitem" to="/" onClick={() => setOpen(false)}>
              <LuHome /> Home
            </Link>
            <button role="menuitem" type="button" className="danger" onClick={handleLogout}>
              <LuLogOut /> Log out
            </button>
          </nav>
        </div>
      )}
    </div>
  );
};

export default UserMenu;
