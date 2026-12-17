import React from "react";

const ThemeToggle = ({ theme, onToggle }) => {
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={onToggle}
      title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
      aria-label="Toggle chat theme"
    >
      {theme === "light" ? "🌙" : "☀️"}
    </button>
  );
};

export default ThemeToggle;