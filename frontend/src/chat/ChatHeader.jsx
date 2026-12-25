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
    <header className="flex min-h-[76px] items-center gap-3  border-b border-[#eeeafd] bg-white/95 px-4 py-3 backdrop-blur md:px-6">
      <button
        type="button"
        className="flex h-9 w-9  shrink-0 items-center justify-center rounded-xl text-xl text-slate-500 hover:bg-lavender-50 md:hidden"
        onClick={onOpenSidebar}
        aria-label="Open contacts"
      >
        ☰
      </button>

      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-lavender-100 text-lg font-bold text-lavender-700">
          {isGroup ? "👥" : avatarLetter}

        {!isGroup && isOnline && (
          <span className="absolute bottom-0 right-0 h-3 w-3  rounded-full border-2 border-white bg-emerald-500" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h2 className="truncate text-sm font-bold text-slate-800 md:text-base">{displayName}</h2>
        <p className="mt-1 truncate text-xs text-slate-400">{subtitle}</p>
      </div>

      <div className="hidden w-full max-w-[240px] items-center rounded-xl bg-[#f6f4fc] px-3 py-2 sm:flex ">
        <input
          type="text"
          placeholder="Search messages..."
          value={search}
          className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
          onChange={(event) => setSearch(event.target.value)}
        />

        {search && (
          <button type="button" onClick={() => setSearch("")} className="ml-2 text-slate-400 hover:text-slate-700">
            ×
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenTheme}
        title="Customize chat wallpaper"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lavender-50 text-lg text-lavender-700 transition hover:bg-lavender-100"
      >
        ☀️
      </button> 
     </header>
  );
};

export default ChatHeader;