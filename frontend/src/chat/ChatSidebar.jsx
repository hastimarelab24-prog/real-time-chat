
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  LuPlus,
  LuUsers,
  LuX,
  LuUsersRound,
  LuRefreshCw,LuPhone
} from "react-icons/lu";

import { getId } from "../utils/chatUtils";
import API from "../services/api";

const getUserName = (user) => {
  if (!user) return "Unknown User";

  return (
    user.fullName ||
    user.name ||
    user.username ||
    user.firstName ||
    user.email ||
    "Unknown User"
  );
};

const ChatSidebar = ({
  contacts = [],
  group=[],
  receiverId,
  selectedGroupId,
  onlineUsers = [],
  loading = false,
  // groupsLoading = false,
  search = "",
  setSearch,
  getLastMessage,
  onContactClick,
  onGroupClick,
  onRefreshGroups,
}) => {
  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [groupError, setGroupError] = useState("");
  const[active,setActive] = useState(false)

  const getCurrentUserId = () => {
    const directId =
      localStorage.getItem("userId") ||
      localStorage.getItem("currentUserId");

    if (directId) return directId;

    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      return user._id || user.id || user.userId || "";
    } catch {
      return "";
    }
  };

  // FETCH GROUPS
  const fetchGroups = async () => {
    const userId = getCurrentUserId();

    if (!userId) {
      setGroups([]);
      return;
    }

    try {
      setGroupsLoading(true);
      setGroupError("");

      // Same endpoint as GroupPage.jsx
      const response = await API.get(`/groups/user/${userId}`);

      const groupData =
        response.data?.groups ||
        response.data?.data ||
        [];

      setGroups(Array.isArray(groupData) ? groupData : []);
    } catch (error) {
      console.error(
        "Fetch groups error:",
        error.response?.data || error.message
      );

      setGroupError(
        error.response?.data?.message || "Unable to load groups"
      );
      setGroups([]);
    } finally {
      setGroupsLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  // PRIVATE CHAT SEARCH
  const filteredContacts = contacts.filter((contact) => {
    const value = (search || "").toLowerCase().trim();

    return (
      getUserName(contact).toLowerCase().includes(value) ||
      (contact.email || "").toLowerCase().includes(value)
    );
  });

  // GROUP SEARCH
  const filteredGroups = groups.filter((group) => {
    const value = (search || "").toLowerCase().trim();

    const name =
      group.name ||
      group.groupName ||
      "Unnamed Group";

    return name.toLowerCase().includes(value);
  });
  // online status 
  const isOnline = (contact) => {
    const id = getId(contact);

    return (
      onlineUsers.some((userId) => String(userId) === String(id)) ||
      Boolean(contact.isOnline)
    );
  };

  // CREATE GROUP
  const handleCreateGroup = () => {
    setShowMenu(false);
    navigate("/groups");
  };

  // OPEN GROUP CHAT
  const handleGroupClick = (group) => {
    // navigate("/groups", {
    //   state: {
    //     groupId: getId(group),
    //     group,
    //   },
    // });
    const groupId = getId(group);
    if(!group || !groupId) {
      console.error("invalid group selected",group);
      return
    };
    console.log("clicked group",group);
    console.log("clicked group id",groupId);
    
    onGroupClick({...group,_id:groupId});
  };

  return (
    <aside className="flex h-full w-full flex-col border-r border-[#eeeafd] bg-white">

      {/* HEADER */}
      <div className=" flex items-center justify-between px-5 pb-4 pt-6">
        <h2 className="text-2xl font-bold tracking-tight text-slate-800">Chats</h2>
          {/* <button type="button" onClick={()=>navigate("/calls")}
            className="flex w-full item-center gap-3 px-4 py-3 text-left text-sm text-gray-700 hover:bg-blue-50">
            <LuPhone size={19}/> Calls
          </button> */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowMenu((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender-600 text-white shadow-md shadow-lavender-200 transition hover:bg-lavender700"
            title="New Group"
          >
            {showMenu ? <LuX size={21} /> : <LuPlus size={22} />}
          </button>

          {showMenu && (
            <div className="absolute right-0 top-11 z-50 w-48 rounded-xl border bg-white py-2 shadow-xl">
              <button
                type="button"
                onClick={handleCreateGroup}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-gray-700 hover:bg-lavender-50 hover:text-lavender-700"
              >
                <LuUsers size={19} />
                New Group
              </button>
            </div>
          )}
        </div>
      </div>

      {/* SEARCH */}
      <div className="px-5 pb-5 ">
        <div className="flex items-center gap-2 rounded-xl bg-[#f6f4fc] px-4 py-3 ring-l ring-transparent transition focus-within:ring-lavender-300 ">
          <span className="text-lg text-slate-400 ">⌕</span>
        <input
          type="text"
          placeholder="Search contacts and groups..."
          value={search || ""}
          onChange={(e) => setSearch?.(e.target.value)}
          className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
        />
        </div>
      </div>

      {/* PRIVATE CHATS */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 ">

        <div className="px-3 mb-2 flex items-center justify-between ">
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500">
            Private Chats
          </h3>
          <span className="text-xs text-slate-400">
            {filteredContacts.length}
          </span>
        </div>

        {loading ? (
          <p className="px-3 py-3 text-center text-sm text-slate-400">Loading contacts...</p>
        ) : filteredContacts.length === 0 ? (
          <p className="px-3 py-5 text-center text-sm text-slate-400xt">No contacts found</p>
        ) : (
          filteredContacts.map((contact) => {
            const contactId = getId(contact);
            const online = isOnline(contact);

            return (
              <button
                type="button"
                key={contactId}
                className={`mb-1 flex w-full items-center gap-3 rounded-2xl px-3  py-3 text-left transition ${
                  String(contactId) === String(receiverId)
                    ? "bg-lavender-100"
                    : "hover:bg-slate-50"
                }`}
                onClick={() => onContactClick?.(contact)}
              >
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-lavender-500 to-lavender-700 text-lg font-bold text-white">
                  {getUserName(contact).charAt(0).toUpperCase()}
                  {online && <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />}
                </div>

                <div className="min-w-0 flex-1">
                  <strong className={`truncate text-sm font-semibold ${ active ? "text-lavender-700" :"text-slate-800"}`}>{getUserName(contact)}</strong>

                  <p className="mt-1 truncate text-xs text-slate-400">
                    {getLastMessage?.(contact) || "No messages yet"}
                  </p>
                </div>
              </button>
            );
          })
        )}

        {/* GROUP CHATS */}
        <div className=" mb-2 mt-5 flex items-center justify-between border-t border-slate-100 px-3 py-3">
          <div className="flex items-center gap-2">
            <LuUsersRound size={18} className="text-lavender-600" />

            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500">
              Group Chats
            </h3>

            <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-lavender-700">
              {groups.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onRefreshGroups}
            title="Refresh groups"
            className="rounded-full p-2 text-blue-600 hover:bg-lavender-50 hover:text-lavender-600"
          >
            <LuRefreshCw size={16} />
          </button>
        </div>

        {groupsLoading ? (
          <p className="px-3 py-5 text-center text-sm text-slate-400">Loading groups...</p>
        ) : groupError ? (
          <p className="px-3 py-3 text-center text-sm text-red-500">
            {groupError}
          </p>
        ) : filteredGroups.length === 0 ? (
          <p className="px-3 py-5 text-center text-sm text-slate-400">No groups found</p>
        ) : (
          filteredGroups.map((group) => {
            const groupId = getId(group);
            const groupName =
              group.name ||
              group.groupName ||
              "Unnamed Group";

            const memberCount = group.members?.length || 0;
            const active = String(selectedGroupId) === String(groupId)

            return (
              <button
                type="button"
                key={groupId}
                className={`mb-1 flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition ${active ? "active-contact" :""}`}
                onClick={() => handleGroupClick(group)}
              >
                <div className="contact-avatar bg-blue-600 text-white">
                  {group.groupImage ? (
                    <img
                      src={group.groupImage}
                      alt={groupName}
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    <LuUsersRound size={22} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <strong className="truncate text-sm font-semibold text-slate-800">{groupName}</strong>

                  <small className="mt-1 text-xs text-slate-400">
                    {memberCount} members
                  </small>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
};

export default ChatSidebar;
