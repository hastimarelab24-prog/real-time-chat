
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";

import API from "../../services/api";
import socket from "../../services/socket";

const getId = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return String(value._id || value.id || value.userId || "");
};

const getGroupIdFromMessage = (item) => getId(item?.groupId);

const formatDuration = (seconds = 0) => {
  const total = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(total / 60);
  const remainingSeconds = total % 60;

  return `${minutes}m ${String(remainingSeconds).padStart(2, "0")}s`;
};

const formatTime = (date) => {
  if (!date) return "";

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "";

  return parsedDate.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getCallStatus = (item) => {
  switch (item.callStatus) {
    case "completed":
      return `Completed · ${formatDuration(item.callDuration)}`;

    case "missed":
      return "Missed call";

    case "rejected":
      return "Rejected call";

    case "cancelled":
      return "Cancelled call";

    case "accepted":
      return "Call in progress";

    case "ringing":
      return "Calling...";

    default:
      return "Call";
  }
};

const GroupCallMessage = ({ item, own }) => {
  const isVideo = item.callType === "video";

  return (
    <div
      className={`flex min-w-[210px] items-center gap-3 rounded-xl border p-3 ${
        own
          ? "border-blue-100 bg-blue-50"
          : "border-slate-100 bg-white"
      }`}
    >
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-2xl">
        {isVideo ? "📹" : "📞"}
      </div>

      <div className="min-w-0">
        <strong className="block text-sm font-semibold text-slate-800">
          {isVideo ? "Group Video Call" : "Group Voice Call"}
        </strong>

        <span className="mt-1 block text-xs text-slate-600">
          {own ? "Outgoing" : "Incoming"}
        </span>

        <span className="mt-1 block text-xs font-medium text-slate-700">
          {getCallStatus(item)}
        </span>
      </div>
    </div>
  );
};

const GroupPage = () => {
  const userId = localStorage.getItem("userId");
  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);
  const [groupName, setGroupName] = useState("");
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [message, setMessage] = useState("");
  const [users, setUsers] = useState([]);
  const [groupMessages, setGroupMessages] = useState([]);
  const [description, setDescription] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [error, setError] = useState("");
  const [typingUsers, setTypingUsers] = useState([]);

  const selectedGroupIdRef = useRef(null);

  useEffect(() => {
    selectedGroupIdRef.current = getId(selectedGroup);
  }, [selectedGroup]);

  // --------------------------------------------------
  // FETCH GROUPS
  // --------------------------------------------------

  const fetchGroups = useCallback(async () => {
    if (!userId) return;

    try {
      const res = await API.get(`/groups/user/${userId}`);

      const list = Array.isArray(res.data?.groups)
        ? res.data.groups
        : [];

      setGroups(list);
    } catch (err) {
      console.error("Fetch groups error:", err.response?.data || err);
      setError(
        err.response?.data?.message || "Failed to load groups."
      );
    }
  }, [userId]);

  // --------------------------------------------------
  // FETCH USERS
  // --------------------------------------------------

  const fetchUsers = useCallback(async () => {
    if (!userId) return;

    try {
      const res = await API.get("/users");

      const list =
        res.data?.users ||
        res.data?.data ||
        [];

      setUsers(
        Array.isArray(list)
          ? list.filter((user) => getId(user) !== String(userId))
          : []
      );
    } catch (err) {
      console.error("Fetch users error:", err.response?.data || err);
    }
  }, [userId]);

  // --------------------------------------------------
  // FETCH GROUP MESSAGES + CALL HISTORY
  // --------------------------------------------------

  const fetchMessages = useCallback(
    async (groupId) => {
      if (!groupId || !userId) return;

      try {
        setMessagesLoading(true);

        const res = await API.get(
          `/groups/${groupId}/messages`,
          {
            params: { userId },
          }
        );

        console.log("GROUP MESSAGES API:", res.data);

        const messages = Array.isArray(res.data?.messages)
          ? res.data.messages
          : [];

        const callHistory = messages.filter(
          (item) => item.messageType === "call"
        );

        console.log("GROUP CALL HISTORY:", callHistory);

        setGroupMessages(messages);
      } catch (err) {
        console.error(
          "Fetch group messages error:",
          err.response?.data || err
        );

        setError(
          err.response?.data?.message ||
            "Unable to load group messages."
        );
      } finally {
        setMessagesLoading(false);
      }
    },
    [userId]
  );

  // --------------------------------------------------
  // ADD OR UPDATE MESSAGE
  // Handles new messages and call-history status updates
  // --------------------------------------------------

  const upsertGroupMessage = useCallback((newMessage) => {
    if (!newMessage?._id) return;

    const newId = String(newMessage._id);

    setGroupMessages((previous) => {
      const oldMessages = Array.isArray(previous)
        ? previous
        : [];

      const exists = oldMessages.some(
        (item) => String(item._id) === newId
      );

      if (exists) {
        return oldMessages.map((item) =>
          String(item._id) === newId
            ? { ...item, ...newMessage }
            : item
        );
      }

      return [...oldMessages, newMessage].sort(
        (a, b) =>
          new Date(a.createdAt || 0).getTime() -
          new Date(b.createdAt || 0).getTime()
      );
    });
  }, []);

  // --------------------------------------------------
  // SOCKET CONNECTION AND LISTENERS
  // --------------------------------------------------

  useEffect(() => {
    if (!userId) {
      navigate("/login");
      return;
    }

    fetchGroups();
    fetchUsers();

    const registerSocket = () => {
      socket.emit("join", userId);

      const currentGroupId = selectedGroupIdRef.current;

      if (currentGroupId) {
        socket.emit("join-group", {
          groupId: currentGroupId,
        });
      }
    };

    const handleGroupMessage = (newMessage) => {
      if (!newMessage?._id) return;

      const messageGroupId = getGroupIdFromMessage(newMessage);
      const currentGroupId = selectedGroupIdRef.current;

      // Do not display another group's messages in this chat.
      if (
        !currentGroupId ||
        messageGroupId !== String(currentGroupId)
      ) {
        return;
      }

      console.log("GROUP MESSAGE RECEIVED:", newMessage);
      console.log("MESSAGE TYPE:", newMessage.messageType);
      console.log("CALL STATUS:", newMessage.callStatus);

      upsertGroupMessage(newMessage);
    };

    const handleGroupUpdated = (updatedGroup) => {
      if (!updatedGroup?._id) return;

      setGroups((previous) => {
        const exists = previous.some(
          (item) => getId(item) === getId(updatedGroup)
        );

        if (exists) {
          return previous.map((item) =>
            getId(item) === getId(updatedGroup)
              ? updatedGroup
              : item
          );
        }

        return [updatedGroup, ...previous];
      });

      setSelectedGroup((previous) =>
        getId(previous) === getId(updatedGroup)
          ? updatedGroup
          : previous
      );
    };

    const handleGroupRemoved = ({ groupId } = {}) => {
      const removedId = String(groupId || "");

      setGroups((previous) =>
        previous.filter((item) => getId(item) !== removedId)
      );

      setSelectedGroup((previous) => {
        if (getId(previous) === removedId) {
          selectedGroupIdRef.current = null;
          setGroupMessages([]);
          return null;
        }

        return previous;
      });
    };

    const handleTyping = ({ groupId, userId: typingId } = {}) => {
      if (
        String(groupId || "") !==
          String(selectedGroupIdRef.current || "") ||
        String(typingId || "") === String(userId)
      ) {
        return;
      }

      setTypingUsers((previous) =>
        previous.includes(typingId)
          ? previous
          : [...previous, typingId]
      );
    };

    const handleStopTyping = ({
      groupId,
      userId: typingId,
    } = {}) => {
      if (
        groupId &&
        String(groupId) !==
          String(selectedGroupIdRef.current || "")
      ) {
        return;
      }

      setTypingUsers((previous) =>
        previous.filter(
          (id) => String(id) !== String(typingId)
        )
      );
    };

    if (socket.connected) {
      registerSocket();
    } else {
      socket.on("connect", registerSocket);
      socket.connect();
    }

    // Only one receive-group-message listener.
    // It also updates an existing call card when its status changes.
    socket.on("receive-group-message", handleGroupMessage);

    // Optional separate event emitted by the backend call-history helper.
    socket.on("group-call-history-updated", handleGroupMessage);

    socket.on("group-updated", handleGroupUpdated);
    socket.on("group-removed", handleGroupRemoved);
    socket.on("group-typing", handleTyping);
    socket.on("group-stop-typing", handleStopTyping);

    return () => {
      socket.off("connect", registerSocket);
      socket.off("receive-group-message", handleGroupMessage);
      socket.off("group-call-history-updated", handleGroupMessage);
      socket.off("group-updated", handleGroupUpdated);
      socket.off("group-removed", handleGroupRemoved);
      socket.off("group-typing", handleTyping);
      socket.off("group-stop-typing", handleStopTyping);
    };
  }, [
    userId,
    navigate,
    fetchGroups,
    fetchUsers,
    upsertGroupMessage,
  ]);

  // --------------------------------------------------
  // OPEN GROUP
  // --------------------------------------------------

  const openGroup = async (selected) => {
    if (!selected?._id) return;

    const newGroupId = String(selected._id);
    const oldGroupId = selectedGroupIdRef.current;

    if (oldGroupId && oldGroupId !== newGroupId) {
      socket.emit("leave-group", {
        groupId: oldGroupId,
      });
    }

    // Update ref immediately so socket events are filtered correctly.
    selectedGroupIdRef.current = newGroupId;

    setSelectedGroup(selected);
    setGroupMessages([]);
    setTypingUsers([]);
    setError("");

    const joinGroup = () => {
      socket.emit("join-group", {
        groupId: newGroupId,
      });
    };

    if (socket.connected) {
      joinGroup();
    } else {
      socket.once("connect", joinGroup);
      socket.connect();
    }

    await fetchMessages(newGroupId);
  };

  // --------------------------------------------------
  // CREATE GROUP
  // --------------------------------------------------

  const createGroup = async (e) => {
    e.preventDefault();

    if (!groupName.trim()) {
      setError("Group name is required.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await API.post("/groups", {
        userId,
        name: groupName.trim(),
        description: description.trim(),
        members: selectedMembers,
      });

      const createdGroup = res.data?.group;

      if (!createdGroup?._id) {
        throw new Error("Group was created but no group data was returned.");
      }

      setGroups((previous) => [
        createdGroup,
        ...previous.filter(
          (item) => getId(item) !== getId(createdGroup)
        ),
      ]);

      setShowCreate(false);
      setGroupName("");
      setDescription("");
      setSelectedMembers([]);

      await openGroup(createdGroup);
    } catch (err) {
      console.error("Create group error:", err.response?.data || err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Group creation failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // SEND GROUP MESSAGE
  // --------------------------------------------------

  const sendMessage = (e) => {
    e.preventDefault();

    const trimmed =
      typeof message === "string" ? message.trim() : "";

    if (!trimmed || !selectedGroup?._id) return;

    socket.emit(
      "send-group-message",
      {
        groupId: selectedGroup._id,
        text: trimmed,
      },
      (response) => {
        if (response?.success === false) {
          setError(response.message || "Failed to send message.");
        }

        if (response?.success && response.message) {
          upsertGroupMessage(response.message);
        }
      }
    );

    setMessage("");

    socket.emit("group-stop-typing", {
      groupId: selectedGroup._id,
    });
  };

  // --------------------------------------------------
  // TYPING
  // --------------------------------------------------

  const handleMessageTyping = (value) => {
    setMessage(value);

    if (!selectedGroup?._id) return;

    if (value.trim()) {
      socket.emit("group-typing", {
        groupId: selectedGroup._id,
      });
    } else {
      socket.emit("group-stop-typing", {
        groupId: selectedGroup._id,
      });
    }
  };

  // --------------------------------------------------
  // MEMBERS
  // --------------------------------------------------

  const toggleMember = (id) => {
    setSelectedMembers((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  const isAdmin = selectedGroup?.admins?.some(
    (admin) => getId(admin) === String(userId)
  );

  // --------------------------------------------------
  // DELETE MESSAGE
  // --------------------------------------------------

  const deleteMessage = async (item) => {
    if (!item?._id || !window.confirm("Delete this message for everyone?")) {
      return;
    }

    try {
      await API.delete(`/groups/messages/${item._id}`, {
        data: { userId },
      });

      setGroupMessages((previous) =>
        previous.map((msg) =>
          String(msg._id) === String(item._id)
            ? {
                ...msg,
                text: "",
                deletedForEveryone: true,
              }
            : msg
        )
      );
    } catch (err) {
      console.error("Delete group message error:", err.response?.data || err);

      setError(
        err.response?.data?.message || "Failed to delete message."
      );
    }
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="flex h-[calc(100dvh-64px)] overflow-hidden bg-slate-50 text-slate-800 max-md:h-[calc(100dvh-56px)]">

      {/* SIDEBAR */}
      <aside className="flex w-80 shrink-0 flex-col border-r border-slate-200 bg-white max-md:w-[110px]">

        <div className="flex items-center justify-between gap-2 border-b border-slate-200 p-[18px] max-md:flex-wrap max-md:justify-center max-md:p-2">
          <button
            type="button"
            onClick={() => navigate("/chat")}
            className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium hover:bg-slate-200 max-md:px-2 max-md:py-1"
          >
            ← Back
          </button>

          <h2 className="text-xl font-bold max-md:text-sm">
            Groups
          </h2>

          <button
            type="button"
            onClick={() => {
              setError("");
              setShowCreate(true);
            }}
            className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 max-md:px-2 max-md:py-1 max-md:text-xs"
          >
            + Create
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {groups.map((item) => (
            <button
              type="button"
              key={item._id}
              onClick={() => openGroup(item)}
              className={`mb-1 flex w-full items-center gap-3 rounded-xl p-3 text-left transition max-md:flex-col max-md:gap-1 max-md:p-2 max-md:text-center ${
                getId(selectedGroup) === getId(item)
                  ? "bg-blue-50 ring-1 ring-blue-200"
                  : "hover:bg-slate-100"
              }`}
            >
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-blue-600 text-lg font-bold text-white">
                {item.name?.charAt(0).toUpperCase() || "G"}
              </div>

              <div className="min-w-0">
                <strong className="block truncate text-sm font-semibold max-md:text-xs">
                  {item.name}
                </strong>

                <small className="mt-1 block text-xs text-slate-500 max-md:text-[10px]">
                  {item.members?.length || 0} members
                </small>
              </div>
            </button>
          ))}

          {!groups.length && (
            <p className="p-5 text-center text-sm text-slate-500">
              You have not joined any groups.
            </p>
          )}
        </div>
      </aside>

      {/* MAIN CHAT */}
      <main className="flex min-w-0 flex-1 flex-col">

        {error && (
          <div className="mx-4 mt-3 flex items-center justify-between rounded-lg bg-red-100 px-4 py-2 text-sm text-red-700">
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              className="ml-3 font-bold"
            >
              ×
            </button>
          </div>
        )}

        {selectedGroup ? (
          <>
            {/* GROUP HEADER */}
            <header className="border-b border-slate-200 bg-white px-6 py-4">
              <h2 className="text-lg font-bold">
                {selectedGroup.name}
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                {selectedGroup.members?.length || 0} members
                {isAdmin ? " · Admin" : ""}
              </p>
            </header>

            {/* MESSAGES */}
            <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5 max-md:p-2">

              {messagesLoading && (
                <p className="text-center text-sm text-slate-400">
                  Loading messages...
                </p>
              )}

              {!messagesLoading && groupMessages.length === 0 && (
                <p className="mt-5 text-center text-sm text-slate-400">
                  No messages yet. Start the conversation.
                </p>
              )}

              {groupMessages.map((item) => {
                const sender = item.senderId;
                const senderId = getId(sender);
                const own = senderId === String(userId);

                return (
                  <div
                    key={item._id}
                    className={`flex ${
                      own ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[75%] break-words rounded-xl px-4 py-3 shadow-sm max-md:max-w-[90%] ${
                        own ? "bg-blue-100" : "bg-white"
                      }`}
                    >
                      {!own && (
                        <strong className="mb-1 block text-xs font-semibold text-blue-600">
                          {sender?.name ||
                            sender?.fullName ||
                            sender?.username ||
                            "Member"}
                        </strong>
                      )}

                      {/* CALL HISTORY CARD */}
                      {item.messageType === "call" ? (
                        <GroupCallMessage
                          item={item}
                          own={own}
                        />
                      ) : item.deletedForEveryone ? (
                        <em className="text-sm text-slate-500">
                          This message was deleted.
                        </em>
                      ) : (
                        <p className="whitespace-pre-wrap text-sm">
                          {item.text}
                        </p>
                      )}

                      <small className="mt-2 block text-right text-[10px] text-slate-500">
                        {formatTime(item.createdAt)}
                      </small>

                      {own && !item.deletedForEveryone && (
                        <button
                          type="button"
                          onClick={() => deleteMessage(item)}
                          className="mt-1 block text-xs text-red-600 hover:text-red-800"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {typingUsers.length > 0 && (
                <p className="text-xs italic text-slate-500">
                  {typingUsers.length} member(s) typing...
                </p>
              )}
            </div>

            {/* MESSAGE INPUT */}
            <form
              onSubmit={sendMessage}
              className="flex gap-2 border-t border-slate-200 bg-white p-3"
            >
              <input
                type="text"
                value={message}
                onChange={(e) =>
                  handleMessageTyping(e.target.value)
                }
                placeholder="Type a group message..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />

              <button
                type="submit"
                disabled={!message.trim()}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="grid flex-1 place-items-center p-6 text-center text-slate-500">
            <p>Select a group from the sidebar to start chatting.</p>
          </div>
        )}
      </main>

      {/* CREATE GROUP MODAL */}
      {showCreate && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <form
            onSubmit={createGroup}
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <h3 className="mb-4 text-lg font-bold">
              Create New Group
            </h3>

            <input
              type="text"
              placeholder="Group name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />

            <textarea
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              rows={2}
            />

            <div className="mb-4 max-h-40 overflow-y-auto rounded-lg border border-slate-200 p-2">
              {users.map((user) => (
                <label
                  key={user._id}
                  className="flex cursor-pointer items-center gap-2 py-1 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(user._id)}
                    onChange={() => toggleMember(user._id)}
                  />

                  <span>{user.name || user.email}</span>
                </label>
              ))}

              {!users.length && (
                <p className="p-2 text-xs text-slate-500">
                  No other users found.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {loading ? "Creating..." : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default GroupPage;
