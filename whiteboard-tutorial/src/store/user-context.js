import { createContext } from "react";

const userContext = createContext({
  user: null,
  loading: false,
  refreshUser: () => {},
  updateProfile: async () => {},
  logout: () => {},
});

export default userContext;
