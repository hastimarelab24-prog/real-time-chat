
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
    <aside className="chat-sidebar">

      {/* HEADER */}
      <div className="sidebar-header flex items-center justify-between">
        <h2>Chats</h2>
          {/* <button type="button" onClick={()=>navigate("/calls")}
            className="flex w-full item-center gap-3 px-4 py-3 text-left text-sm text-gray-700 hover:bg-blue-50">
            <LuPhone size={19}/> Calls
          </button> */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowMenu((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-700"
            title="New Group"
          >
            {showMenu ? <LuX size={21} /> : <LuPlus size={22} />}
          </button>

          {showMenu && (
            <div className="absolute right-0 top-11 z-50 w-48 rounded-xl border bg-white py-2 shadow-xl">
              <button
                type="button"
                onClick={handleCreateGroup}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-gray-700 hover:bg-blue-50"
              >
                <LuUsers size={19} />
                New Group
              </button>
            </div>
          )}
        </div>
      </div>

      {/* SEARCH */}
      <div className="contact-search">
        <input
          type="text"
          placeholder="Search contacts and groups..."
          value={search || ""}
          onChange={(e) => setSearch?.(e.target.value)}
        />
      </div>

      {/* PRIVATE CHATS */}
      <div className="contact-list">

        <div className="px-3 py-2">
          <h3 className="text-sm font-semibold text-gray-500">
            Private Chats
          </h3>
        </div>

        {loading ? (
          <p className="empty-text">Loading contacts...</p>
        ) : filteredContacts.length === 0 ? (
          <p className="empty-text">No contacts found</p>
        ) : (
          filteredContacts.map((contact) => {
            const contactId = getId(contact);
            const online = isOnline(contact);

            return (
              <button
                type="button"
                key={contactId}
                className={`contact-item ${
                  String(contactId) === String(receiverId)
                    ? "active-contact"
                    : ""
                }`}
                onClick={() => onContactClick?.(contact)}
              >
                <div className="contact-avatar">
                  {getUserName(contact).charAt(0).toUpperCase()}

                  {online && <span className="online-dot" />}
                </div>

                <div className="contact-info">
                  <strong>{getUserName(contact)}</strong>

                  <small>
                    {getLastMessage?.(contact) || "No messages yet"}
                  </small>
                </div>
              </button>
            );
          })
        )}

        {/* GROUP CHATS */}
        <div className="flex items-center justify-between border-t px-3 py-3">
          <div className="flex items-center gap-2">
            <LuUsersRound size={18} />

            <h3 className="text-sm font-semibold text-gray-500">
              Group Chats
            </h3>

            <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs">
              {groups.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onRefreshGroups}
            title="Refresh groups"
            className="rounded-full p-2 text-blue-600 hover:bg-blue-50"
          >
            <LuRefreshCw size={16} />
          </button>
        </div>

        {groupsLoading ? (
          <p className="empty-text">Loading groups...</p>
        ) : groupError ? (
          <p className="px-3 py-3 text-center text-sm text-red-500">
            {groupError}
          </p>
        ) : filteredGroups.length === 0 ? (
          <p className="empty-text">No groups found</p>
        ) : (
          filteredGroups.map((group) => {
            const groupId = getId(group);
            const groupName =
              group.name ||
              group.groupName ||
              "Unnamed Group";

            const memberCount = group.members?.length || 0;

            return (
              <button
                type="button"
                key={groupId}
                className={`contact-item w-full ${String(selectedGroupId) === String(groupId) ? "active-contact" :""}`}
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

                <div className="contact-info">
                  <strong>{groupName}</strong>

                  <small>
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
