import { createContext, useContext, useEffect, useState } from "react";

// Day = "library café", Night = "night café" (dark roast + candlelight).
// The choice is remembered in this browser.

const ThemeContext = createContext(null);
const STORAGE_KEY = "scholartrack-theme";

function savedTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "night" ? "night" : "day";
  } catch {
    return "day";
  }
}

// Chart colours for each theme (Recharts needs real colour values, not CSS variables)
export const CHART_THEMES = {
  day: {
    status: { interested: "#a8927a", preparing: "#d4a03f", submitted: "#5f7f99", accepted: "#6f8f5e", rejected: "#b4553a" },
    docs: { need: "#b4553a", in_progress: "#d4a03f", have: "#6f8f5e" },
    line: "#3b2a20", grid: "#d9c5a5", axis: "#6b4a35", cursor: "#f3e6cf",
    tooltip: { background: "#fffaf0", border: "2px solid #3b2a20", color: "#3b2a20", boxShadow: "3px 3px 0 #3b2a20" },
  },
  night: {
    status: { interested: "#8c7a66", preparing: "#e0a84a", submitted: "#7a9cb8", accepted: "#8fae7c", rejected: "#d9734f" },
    docs: { need: "#d9734f", in_progress: "#e0a84a", have: "#8fae7c" },
    line: "#0c0806", grid: "#4a3829", axis: "#c4a88a", cursor: "#3a2c22",
    tooltip: { background: "#2b211b", border: "2px solid #0c0806", color: "#f3e4c8", boxShadow: "3px 3px 0 #0c0806" },
  },
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(savedTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // storage unavailable: the theme still works for this visit
    }
  }, [theme]);

  const toggle = () => setTheme((t) => (t === "night" ? "day" : "night"));

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
