import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import userContext from "./user-context";
import boardContext from "./board-context";
import { API_URL } from "../config";
import socket from "../utils/socket";

const TOKEN_KEY = "whiteboard_user_token";
const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}` });

// Holds the signed-in user's profile (name, email, avatar, board stats) for the
// whole app, and the one place that signs a user out.
const UserProvider = ({ children }) => {
  const { isUserLoggedIn, setUserLoginStatus } = useContext(boardContext);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    socket.disconnect();
    setUser(null);
    setUserLoginStatus(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    setLoading(true);
    try {
      const { data } = await axios.get(`${API_URL}/api/users/me`, { headers: authHeaders() });
      setUser(data);
    } catch (error) {
      // Expired or invalid token: sign out instead of showing a half-working app.
      if (error.response?.status === 401 || error.response?.status === 404) logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  const updateProfile = useCallback(async (fields) => {
    const { data } = await axios.put(`${API_URL}/api/users/me`, fields, { headers: authHeaders() });
    setUser(data);
    return data;
  }, []);

  useEffect(() => {
    if (isUserLoggedIn) refreshUser();
    else setUser(null);
  }, [isUserLoggedIn, refreshUser]);

  const value = useMemo(
    () => ({ user, loading, refreshUser, updateProfile, logout }),
    [user, loading, refreshUser, updateProfile, logout]
  );

  return <userContext.Provider value={value}>{children}</userContext.Provider>;
};

export const userAuthHeaders = authHeaders;
export default UserProvider;
