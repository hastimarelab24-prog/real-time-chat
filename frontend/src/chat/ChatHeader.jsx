
import React, { useState } from "react";
import {
  Phone,
  Video,
  MoreVertical,
  Search,
  X,
  Sun,
  Moon,
  Users,
  Menu,
} from "lucide-react";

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

  // Group support
  isGroup = false,
  groupName = "",
  groupMembers = [],

  // Call handlers
  onVoiceCall,
  onVideoCall,
}) => {
  const [showMenu, setShowMenu] = useState(false);

  const displayName = isGroup
    ? groupName || "Group"
    : getUserName(receiver);

  const memberCount = Array.isArray(groupMembers)
    ? groupMembers.length
    : 0;

  const subtitle = isGroup
    ? `${memberCount} members`
    : typingUser
    ? "typing..."
    : isOnline
    ? "online"
    : formatLastSeen(receiver?.lastSeen);

  const avatarLetter = isGroup
    ? (groupName || "G").charAt(0).toUpperCase()
    : (getUserName(receiver) || "U").charAt(0).toUpperCase();

  return (
    <header className="relative z-20 flex min-h-[76px] items-center gap-3 border-b border-[#eeeafd] bg-white px-3 py-3 shadow-sm md:px-5">

      {/* MOBILE SIDEBAR */}
      <button
        type="button"
        onClick={onOpenSidebar}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 md:hidden"
        aria-label="Open contacts"
      >
        <Menu size={22} />
      </button>

      {/* USER AVATAR */}
      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f0eaff] text-lg font-bold text-[#7541d8]">

        {isGroup ? (
          <Users size={23} />
        ) : (
          avatarLetter
        )}

        {!isGroup && isOnline && (
          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
        )}
      </div>

      {/* USER DETAILS */}
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-sm font-bold text-slate-800 md:text-base">
          {displayName}
        </h2>

        <p
          className={`mt-1 truncate text-xs ${
            isOnline && !isGroup
              ? "text-emerald-500"
              : "text-slate-400"
          }`}
        >
          {subtitle}
        </p>
      </div>

      {/* MESSAGE SEARCH */}
      <div className="hidden w-full max-w-[220px] items-center rounded-xl bg-[#f6f4fc] px-3 py-2 sm:flex">
        <Search size={17} className="shrink-0 text-slate-400" />

        <input
          type="text"
          placeholder="Search messages..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="ml-2 w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
        />

        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="ml-2 text-slate-400 hover:text-slate-700"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* PRIVATE VOICE CALL */}
      {!isGroup && (
        <button
          type="button"
          onClick={onVoiceCall}
          disabled={!receiver}
          title="Voice Call"
          aria-label="Voice Call"
          className="flex h-10 w-10 shrink-0 items-center justify-center 
          rounded-full text-slate-600 transition hover:bg-[#f0eaff]
           hover:text-[#7541d8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Phone size={21} />
        </button>
      )}

      {/* PRIVATE VIDEO CALL */}
      {!isGroup && (
        <button
          type="button"
          onClick={onVideoCall}
          disabled={!receiver}
          title="Video Call"
          aria-label="Video Call"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-[#f0eaff] hover:text-[#7541d8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Video size={23} />
        </button>
      )}

      {/* THEME */}
      <button
        type="button"
        onClick={onOpenTheme}
        title="Customize chat wallpaper"
        aria-label="Customize chat wallpaper"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-[#f0eaff] hover:text-[#7541d8]"
      >
        {theme?.mode === "dark" ? (
          <Moon size={21} />
        ) : (
          <Sun size={21} />
        )}
      </button>

      {/* MORE MENU */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowMenu((prev) => !prev)}
          title="More options"
          aria-label="More options"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-[#f0eaff]"
        >
          <MoreVertical size={22} />
        </button>

        {showMenu && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setShowMenu(false)}
            />

            <div className="absolute right-0 top-12 z-40 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-2 shadow-xl">

              <button
                type="button"
                onClick={() => {
                  setShowMenu(false);
                  onOpenTheme?.();
                }}
                className="w-full px-4 py-3 text-left text-sm text-slate-700
                 hover:bg-slate-50"
              >
                Customize wallpaper
              </button>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setShowMenu(false);
                }}
                className="w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50"
              >
                Clear search
              </button>

            </div>
          </>
        )}
      </div>

    </header>
  );
};

export default ChatHeader;
