import React from "react";
import ThemeToggle from "./ThemeToggle";
import { getUserName, formatLastSeen } from "../utils/chatUtils";

const ChatHeader = ({
  receiver,
  isOnline,
  typingUser,
  search,
  setSearch,
  onOpenSidebar,
  theme,
  onOpenTheme,

  // group Support
  isGroup = false, groupName = "", groupMembers = [],
}) => {
  const displayName = isGroup ? groupName || "group" : getUserName(receiver);
  // member count
  const memberCount = Array.isArray(groupMembers) ? groupMembers.length :0;

  const subtitle = isGroup ? `${memberCount} members` : typingUser ? "typing..." : isOnline ? "online" : formatLastSeen(receiver?.lastSeen)
  const avatarLetter = isGroup ?(groupName || "G").charAt(0).toUpperCase() :(getUserName(receiver) || "U").charAt(0).toUpperCase();
  return (
    <header className="chat-header">

      <button
        type="button"
        className="mobile-menu-button"
        onClick={onOpenSidebar}
        aria-label="Open contacts"
      >
        ☰
      </button>

      <div className="header-avatar">
          {isGroup ? "👥" : avatarLetter}

        {!isGroup && isOnline && (
          <span className="online-dot" />
        )}
      </div>

      <div className="header-user-info">
        <strong>{displayName}</strong>
        <small>{subtitle}</small>
     
      </div>

      <div className="header-search">
        <input
          type="text"
          placeholder="Search messages..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        {search && (
          <button type="button" onClick={() => setSearch("")}>
            ×
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenTheme}
        className="theme-toggle-btn"
        title="Customize chat wallpaper"
      >
        ☀️
      </button> 
         </header>
  );
};

export default ChatHeader;