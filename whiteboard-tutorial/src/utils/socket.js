import { io } from "socket.io-client";
import { API_URL } from "../config";

const TOKEN_KEY = "whiteboard_user_token";
const readToken = () => localStorage.getItem(TOKEN_KEY);

// The server authenticates the connection itself (handshake auth token) and drops
// sockets without a valid one, so we only connect once a board is opened.
const socket = io(API_URL, {
  autoConnect: false,
  // Evaluated on every (re)connect, so it always carries the current token.
  auth: (cb) => cb({ token: readToken() }),
});

// Token the current connection was opened with.
let connectedToken = null;

// Make sure the socket is connected with the current token. Returns true when a
// (re)connect was started — callers then join their board on the "connect" event.
// Fixes boards becoming read-only after logging in without a page reload: the old
// socket kept whatever token (or none) it had at page load.
export const ensureSocketAuth = () => {
  const token = readToken();
  if (token !== connectedToken) {
    connectedToken = token;
    if (socket.connected || socket.active) socket.disconnect();
    socket.connect();
    return true;
  }
  if (!socket.connected && !socket.active) {
    socket.connect();
    return true;
  }
  return false;
};

export default socket;
