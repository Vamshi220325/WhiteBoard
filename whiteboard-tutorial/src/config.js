// Backend base URL. Defaults to the deployed API; override for local work with
// REACT_APP_API_URL (see .env.production; for local work put it in
// whiteboard-tutorial/.env.development.local, which is git-ignored).
export const API_URL = (
  process.env.REACT_APP_API_URL || "https://whiteboard-z966.onrender.com"
).replace(/\/$/, "");
