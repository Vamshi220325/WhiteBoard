import React, { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  LuPenTool,
  LuLayoutGrid,
  LuUsers,
  LuShare2,
  LuUserPlus,
  LuCalendar,
  LuPencil,
  LuCheck,
  LuX,
  LuExternalLink,
  LuShieldCheck,
  LuAlertTriangle,
  LuLoader2,
  LuLock,
  LuUser,
} from "react-icons/lu";
import userContext from "../../store/user-context";
import { userAuthHeaders } from "../../store/UserProvider";
import { API_URL } from "../../config";
import UserMenu from "../UserMenu";
import Avatar, { AVATAR_COLORS, displayName } from "../UserMenu/Avatar";
import Field from "../Auth/Field";
import s from "./profile.module.css";

const formatDate = (value, opts = { month: "long", day: "numeric", year: "numeric" }) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, opts);
};

const errorText = (err, fallback) => err?.response?.data?.error || fallback;

// Small status line used under each form.
const Status = ({ state }) =>
  state?.text ? (
    <p className={state.ok ? s.ok : s.err} role="status">
      {state.ok ? <LuCheck /> : <LuX />} {state.text}
    </p>
  ) : null;

const Profile = () => {
  const { user, refreshUser, updateProfile, logout } = useContext(userContext);
  const navigate = useNavigate();

  // ----- profile form -----
  const [name, setName] = useState("");
  const [color, setColor] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState(null);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setColor(user.avatarColor || "");
    }
  }, [user]);

  const profileDirty = user && (name.trim() !== (user.name || "") || color !== (user.avatarColor || ""));

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileStatus(null);
    try {
      await updateProfile({ name: name.trim(), avatarColor: color });
      setProfileStatus({ ok: true, text: "Profile saved" });
    } catch (err) {
      setProfileStatus({ ok: false, text: errorText(err, "Couldn't save your profile") });
    } finally {
      setSavingProfile(false);
    }
  };

  // ----- boards -----
  const [boards, setBoards] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState("");

  const loadBoards = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/api/canvas/list`, { headers: userAuthHeaders() });
      setBoards(data);
    } catch {
      setBoards([]);
    }
  };

  useEffect(() => {
    loadBoards();
  }, []);

  const startRename = (board, index) => {
    setEditingId(board._id);
    setDraftTitle(board.title || `Board ${index + 1}`);
  };

  const saveRename = async (board) => {
    const title = draftTitle.trim();
    setEditingId(null);
    if (title === (board.title || "")) return;
    setBoards((list) => list.map((b) => (b._id === board._id ? { ...b, title } : b)));
    try {
      await axios.put(`${API_URL}/api/canvas/rename/${board._id}`, { title }, { headers: userAuthHeaders() });
    } catch {
      loadBoards(); // put the real name back
    }
  };

  // ----- password -----
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [savingPw, setSavingPw] = useState(false);
  const [pwStatus, setPwStatus] = useState(null);
  const pwMismatch = pw.confirm.length > 0 && pw.next !== pw.confirm;

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.next !== pw.confirm) return;
    setSavingPw(true);
    setPwStatus(null);
    try {
      await axios.put(
        `${API_URL}/api/users/me/password`,
        { currentPassword: pw.current, newPassword: pw.next },
        { headers: userAuthHeaders() }
      );
      setPw({ current: "", next: "", confirm: "" });
      setPwStatus({ ok: true, text: "Password updated" });
    } catch (err) {
      setPwStatus({ ok: false, text: errorText(err, "Couldn't change your password") });
    } finally {
      setSavingPw(false);
    }
  };

  // ----- delete account -----
  const [delPassword, setDelPassword] = useState("");
  const [delConfirm, setDelConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [delStatus, setDelStatus] = useState(null);

  const deleteAccount = async (e) => {
    e.preventDefault();
    if (delConfirm !== "DELETE") return;
    setDeleting(true);
    setDelStatus(null);
    try {
      await axios.delete(`${API_URL}/api/users/me`, {
        headers: userAuthHeaders(),
        data: { password: delPassword },
      });
      logout();
      navigate("/", { replace: true });
    } catch (err) {
      setDelStatus({ ok: false, text: errorText(err, "Couldn't delete your account") });
      setDeleting(false);
    }
  };

  const stats = user?.stats || {};
  const myId = user?._id;
  const previewUser = user ? { ...user, name: name.trim(), avatarColor: color } : null;

  return (
    <div className={s.page}>
      <nav className={s.nav}>
        <Link to="/" className={s.brand}>
          <span className={s.logo}>
            <LuPenTool />
          </span>
          Whiteboard
        </Link>
        <div className={s.navRight}>
          <Link to="/board" className={s.navBtn}>
            <LuLayoutGrid /> <span>My boards</span>
          </Link>
          <UserMenu />
        </div>
      </nav>

      <main className={s.main}>
        {/* ---------- Header card ---------- */}
        <section className={s.hero}>
          <div className={s.heroBanner} aria-hidden="true">
            <svg viewBox="0 0 600 120" preserveAspectRatio="none">
              <path d="M0 90 C 120 30, 220 120, 330 70 S 520 20, 600 60" />
              <path d="M0 40 C 160 90, 280 10, 420 50 S 560 100, 600 80" />
            </svg>
          </div>
          <div className={s.heroBody}>
            <Avatar user={previewUser} size={96} className={s.heroAvatar} />
            <div className={s.heroText}>
              <h1>{user ? displayName(previewUser) : "Loading…"}</h1>
              <p>{user?.email}</p>
              {user?.memberSince && (
                <span className={s.since}>
                  <LuCalendar /> Member since {formatDate(user.memberSince)}
                </span>
              )}
            </div>
            <button type="button" className={s.ghostBtn} onClick={refreshUser}>
              Refresh
            </button>
          </div>

          <div className={s.stats}>
            <div>
              <LuLayoutGrid />
              <b>{stats.boardsOwned ?? "–"}</b>
              <span>Your boards</span>
            </div>
            <div>
              <LuUsers />
              <b>{stats.boardsSharedWithMe ?? "–"}</b>
              <span>Shared with you</span>
            </div>
            <div>
              <LuShare2 />
              <b>{stats.boardsIShared ?? "–"}</b>
              <span>Boards you shared</span>
            </div>
            <div>
              <LuUserPlus />
              <b>{stats.collaborators ?? "–"}</b>
              <span>Collaborators</span>
            </div>
          </div>
        </section>

        <div className={s.grid}>
          <div className={s.col}>
            {/* ---------- Profile ---------- */}
            <section className={s.card}>
              <header className={s.cardHead}>
                <span className={s.cardIcon}>
                  <LuUser />
                </span>
                <div>
                  <h2>Profile</h2>
                  <p>How collaborators see you.</p>
                </div>
              </header>
              <form onSubmit={saveProfile} className={s.form}>
                <Field
                  label="Display name"
                  icon={LuUser}
                  placeholder={user?.email?.split("@")[0] || "Your name"}
                  maxLength={50}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <div>
                  <span className={s.label}>Avatar colour</span>
                  <div className={s.swatches}>
                    <button
                      type="button"
                      className={`${s.swatch} ${s.autoSwatch} ${color === "" ? s.swatchOn : ""}`}
                      onClick={() => setColor("")}
                      aria-label="Automatic colour"
                      title="Automatic"
                    >
                      A
                    </button>
                    {AVATAR_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`${s.swatch} ${color === c ? s.swatchOn : ""}`}
                        style={{ background: c }}
                        onClick={() => setColor(c)}
                        aria-label={`Colour ${c}`}
                      />
                    ))}
                  </div>
                </div>
                <div className={s.formFoot}>
                  <Status state={profileStatus} />
                  <button type="submit" className={s.primaryBtn} disabled={!profileDirty || savingProfile}>
                    {savingProfile ? <LuLoader2 className={s.spin} /> : <LuCheck />} Save profile
                  </button>
                </div>
              </form>
            </section>

            {/* ---------- Security ---------- */}
            <section className={s.card}>
              <header className={s.cardHead}>
                <span className={s.cardIcon}>
                  <LuShieldCheck />
                </span>
                <div>
                  <h2>Security</h2>
                  <p>Change the password you log in with.</p>
                </div>
              </header>
              <form onSubmit={changePassword} className={s.form}>
                <Field
                  label="Current password"
                  icon={LuLock}
                  type="password"
                  autoComplete="current-password"
                  value={pw.current}
                  onChange={(e) => setPw({ ...pw, current: e.target.value })}
                  required
                />
                <Field
                  label="New password"
                  icon={LuLock}
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  placeholder="At least 6 characters"
                  value={pw.next}
                  onChange={(e) => setPw({ ...pw, next: e.target.value })}
                  required
                />
                <Field
                  label="Confirm new password"
                  icon={LuLock}
                  type="password"
                  autoComplete="new-password"
                  value={pw.confirm}
                  onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                  required
                />
                {pwMismatch && <p className={s.err}>Passwords don't match yet.</p>}
                <div className={s.formFoot}>
                  <Status state={pwStatus} />
                  <button type="submit" className={s.primaryBtn} disabled={savingPw || pwMismatch}>
                    {savingPw ? <LuLoader2 className={s.spin} /> : <LuShieldCheck />} Update password
                  </button>
                </div>
              </form>
            </section>
          </div>

          <div className={s.col}>
            {/* ---------- Boards ---------- */}
            <section className={s.card}>
              <header className={s.cardHead}>
                <span className={s.cardIcon}>
                  <LuLayoutGrid />
                </span>
                <div>
                  <h2>Your boards</h2>
                  <p>Rename or jump into any board.</p>
                </div>
              </header>

              {boards === null && <p className={s.muted}>Loading boards…</p>}
              {boards?.length === 0 && <p className={s.muted}>No boards yet. Open the board to create one.</p>}

              <ul className={s.boards}>
                {boards?.map((board, i) => {
                  const owner = board.owner && typeof board.owner === "object" ? board.owner : null;
                  const mine = !owner || String(owner._id) === String(myId);
                  const label = board.title || `Board ${i + 1}`;
                  return (
                    <li key={board._id} className={s.board}>
                      <span className={s.boardThumb} aria-hidden="true">
                        {label.slice(0, 1).toUpperCase()}
                      </span>
                      <div className={s.boardMeta}>
                        {editingId === board._id ? (
                          <input
                            className={s.renameInput}
                            value={draftTitle}
                            maxLength={60}
                            autoFocus
                            onChange={(e) => setDraftTitle(e.target.value)}
                            onBlur={() => saveRename(board)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") e.currentTarget.blur();
                              if (e.key === "Escape") setEditingId(null);
                            }}
                          />
                        ) : (
                          <strong>{label}</strong>
                        )}
                        <span>
                          {mine ? "Owned by you" : `Shared by ${displayName(owner)}`}
                          {board.shared?.length > 0 && mine && ` · shared with ${board.shared.length}`}
                          {formatDate(board.updatedAt || board.createdAt, { month: "short", day: "numeric" }) &&
                            ` · ${formatDate(board.updatedAt || board.createdAt, { month: "short", day: "numeric" })}`}
                        </span>
                      </div>
                      <button
                        type="button"
                        className={s.iconBtn}
                        onClick={() => startRename(board, i)}
                        aria-label={`Rename ${label}`}
                        title="Rename"
                      >
                        <LuPencil />
                      </button>
                      <Link to={`/board/${board._id}`} className={s.iconBtn} aria-label={`Open ${label}`} title="Open">
                        <LuExternalLink />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* ---------- Danger zone ---------- */}
            <section className={`${s.card} ${s.danger}`}>
              <header className={s.cardHead}>
                <span className={s.cardIcon}>
                  <LuAlertTriangle />
                </span>
                <div>
                  <h2>Delete account</h2>
                  <p>
                    Permanently deletes your account and every board you own. Boards others shared with you are
                    kept for them. This can't be undone.
                  </p>
                </div>
              </header>
              <form onSubmit={deleteAccount} className={s.form}>
                <Field
                  label="Password"
                  icon={LuLock}
                  type="password"
                  autoComplete="current-password"
                  value={delPassword}
                  onChange={(e) => setDelPassword(e.target.value)}
                  required
                />
                <Field
                  label='Type "DELETE" to confirm'
                  icon={LuAlertTriangle}
                  value={delConfirm}
                  onChange={(e) => setDelConfirm(e.target.value)}
                  required
                />
                <div className={s.formFoot}>
                  <Status state={delStatus} />
                  <button
                    type="submit"
                    className={s.dangerBtn}
                    disabled={delConfirm !== "DELETE" || !delPassword || deleting}
                  >
                    {deleting ? <LuLoader2 className={s.spin} /> : <LuAlertTriangle />} Delete my account
                  </button>
                </div>
              </form>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Profile;
