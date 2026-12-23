
import { useCallback, useEffect, useState } from "react";

const DEFAULT_THEME = {
  mode: "light",
  background: "#efeae2",
  wallpaper: "",
};

const useChatTheme = () => {
  const [themes, setThemes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("chatThemes")) || {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem("chatThemes", JSON.stringify(themes));
  }, [themes]);

  const getTheme = useCallback(
    (chatId) => themes[chatId] || DEFAULT_THEME,
    [themes]
  );

  const updateTheme = useCallback((chatId, newTheme) => {
    if (!chatId || !newTheme) return;

    setThemes((prev) => ({
      ...prev,
      [chatId]: {
        ...(prev[chatId] || DEFAULT_THEME),
        ...newTheme,
      },
    }));
  }, []);

  return {
    getTheme,
    updateTheme,
  };
};

export default useChatTheme;
