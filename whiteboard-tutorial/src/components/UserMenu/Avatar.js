import React from "react";

export const AVATAR_COLORS = [
  "#6d5dfc", "#b14bf4", "#ff5fa2", "#ef4060", "#f59e0b",
  "#12b981", "#0ea5e9", "#3b82f6", "#16131f",
];

// Pick a stable colour for users who haven't chosen one.
const colorFor = (seed = "") => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % (AVATAR_COLORS.length - 1)];
};

export const displayName = (user) =>
  (user?.name && user.name.trim()) || (user?.email ? user.email.split("@")[0] : "You");

export const initialsOf = (user) => {
  const source = (user?.name && user.name.trim()) || user?.email || "?";
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2);
  return letters.toUpperCase();
};

const Avatar = ({ user, size = 36, className, style }) => (
  <span
    className={className}
    aria-hidden="true"
    style={{
      display: "inline-grid",
      placeItems: "center",
      flex: "0 0 auto",
      width: size,
      height: size,
      borderRadius: "50%",
      color: "#fff",
      fontWeight: 700,
      fontSize: Math.round(size * 0.38),
      letterSpacing: "0.02em",
      background: user?.avatarColor || colorFor(user?.email),
      boxShadow: "0 0 0 2px #fff, 0 6px 14px -6px rgba(22,19,31,0.5)",
      ...style,
    }}
  >
    {initialsOf(user)}
  </span>
);

export default Avatar;
