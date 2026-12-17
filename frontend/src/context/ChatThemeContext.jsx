import React, {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";

const ChatThemeContext = createContext();

export const ChatThemeProvider = ({ children }) => {
  const [themes, setThemes] = useState(() => {
    return JSON.parse(localStorage.getItem("chatThemes") || "{}");
  });

  useEffect(() => {
    localStorage.setItem("chatThemes", JSON.stringify(themes));
  }, [themes]);

  const updateTheme = (chatId, theme) => {
    setThemes((prev) => ({
      ...prev,
      [chatId]: {
        ...prev[chatId],
        ...theme,
      },
    }));
  };

  const getTheme = (chatId) => {
    return themes[chatId] || {
      mode: "light",
      background: "#efeae2",
      wallpaper: "",
    };
  };

  return (
    <ChatThemeContext.Provider
      value={{ themes, updateTheme, getTheme }}
    >
      {children}
    </ChatThemeContext.Provider>
  );
};

export const useChatTheme = () =>
  useContext(ChatThemeContext);