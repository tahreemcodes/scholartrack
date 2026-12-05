import { createContext, useContext, useState } from "react";
import { apiRequest } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [username, setUsername] = useState(localStorage.getItem("username"));
  const [token, setToken] = useState(localStorage.getItem("token"));

  function saveSession(data) {
    localStorage.setItem("token", data.token);
    localStorage.setItem("username", data.username);
    setToken(data.token);
    setUsername(data.username);
  }

  async function login(user, password) {
    const data = await apiRequest("/auth/login/", {
      method: "POST",
      body: { username: user, password },
    });
    saveSession(data);
  }

  async function register(user, email, password) {
    const data = await apiRequest("/auth/register/", {
      method: "POST",
      body: { username: user, email, password },
    });
    saveSession(data);
  }

  async function logout() {
    try {
      await apiRequest("/auth/logout/", { method: "POST" });
    } catch {
      // ignore: we clear the session either way
    }
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    setToken(null);
    setUsername(null);
  }

  return (
    <AuthContext.Provider value={{ token, username, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
