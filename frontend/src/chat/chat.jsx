
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { data, useNavigate, useParams } from "react-router-dom";
import API from "../services/api";
import socket from "../services/socket";
import PrivateCall from "../components/PrivateVoiceCall/videoCall";
import GroupCall from "../components/groupcall/GroupCall";
import ChatSidebar from "./ChatSidebar";
import ChatHeader from "./ChatHeader";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import MessageActionMenu from "./MessageActionMenu";
import useChatTheme from "../hooks/useChatTheme";
import useChatMessages from "../hooks/useChatMessages";
import useChatSocket from "../hooks/useChatSocket";

import {
  getId,
  getSenderId,
  getMessageId,
  getMessageText,
  getAttachment,
} from "../utils/chatUtils";

import "../styles/chat.css";
import "../styles/chat-theme.css";
import ChatTheme from "./ChatTheme";

const ALLOWED_FILES = [
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".txt",
  ".zip",
];

const Chat = () => {
  const [translatedMessages, setTranslatedMessages] = useState({});
  const { chatId } = useParams();
  const navigate = useNavigate();

  const senderId = localStorage.getItem("userId") || "";
  const currentUserName =
    localStorage.getItem("username") || "You";

  // CONTACT STATES

  const [contacts, setContacts] = useState([]);
  const [receiver, setReceiver] = useState(null);

  // GROUP STATES

  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [groupMessages, setGroupMessages] = useState([]);
  const [groupMessage, setGroupMessage] = useState("");
  const [groupLoading, setGroupLoading] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false)

  const receiverId = selectedGroup ? "" : chatId || "";

  // OTHER STATES

  const [contactSearch, setContactSearch] = useState("");
  const [messageSearch, setMessageSearch] = useState("");
  const [message, setMessage] = useState("");

  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);

  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showMessageMenu, setShowMessageMenu] = useState(false);

  const [loadingContacts, setLoadingContacts] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] =
    useState(!chatId);

  const [selectedImages, setSelectedImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [showTranslate, setShowTranslate] = useState(false);
  const [translationMessage, setTranslationMessage] = useState(null);
  const [translatedText, setTranslatedText] = useState("");
const [targetLanguage, setTargetLanguage] = useState("en");
  const [translating, setTranslating] = useState(false);
  const [translatingid, setTranslatingId] = useState(false);

const handleTranslate = (message) => {
  if (!message) return;

  const originalText = getMessageText(message);

  if (!originalText?.trim()) {
    setError("No text available to translate.");
    return;
  }

  setTranslationMessage(message);
  setTranslatedText("");
  setTargetLanguage("en");
  setShowTranslate(true);

  closeMessageMenu();
};

const handleRunTranslation = async () => {
  const originalText = getMessageText(translationMessage);

  if (!originalText?.trim()) {
    setError("Message text is empty.");
    return;
  }

  if (!targetLanguage) {
    setError("Please select a language.");
    return;
  }

  try {
    setTranslating(true);

    console.log("Selected language:", targetLanguage);
    console.log("Message:", originalText);

    const response = await fetch("http://localhost:5001/translate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        q: originalText,
        source: "auto",
        target: targetLanguage,
        format: "text",
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || result.message || "Translation failed."
      );
    }

    if (!result.translatedText) {
      throw new Error("Translated text not received.");
    }

    setTranslatedText(result.translatedText);

    const messageId = getMessageId(translationMessage);

    if (messageId) {
      setTranslatedMessages((previous) => ({
        ...previous,
        [messageId]: result.translatedText,
      }));
    }
  } catch (error) {
    console.error("Translation error:", error);
    setError(error.message || "Translation failed.");
  } finally {
    setTranslating(false);
  }
};

  const { getTheme, updateTheme } = useChatTheme();

  const [showTheme, setShowTheme] = useState(false);
  const themeChatId = selectedGroup ? String(selectedGroup._id || selectedGroup.id || selectedGroup.groupId || "")
    : String(receiverId || "")
  const theme = getTheme(themeChatId);

  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const messageInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const groupName =
    selectedGroup?.name ||
    selectedGroup?.groupName ||
    selectedGroup?.title ||
    "Group";

  const groupMembers =
    selectedGroup?.members ||
    selectedGroup?.membersIds ||
    [];

  // LOGIN CHECK

  useEffect(() => {
    if (!senderId) {
      navigate("/login");
    }
  }, [senderId, navigate]);

  // PRIVATE CHAT HOOK

  const {
    messages,
    setMessages,
    loading: loadingMessages,
    sending,
    error,
    setError,
    fetchMessages,
    sendMessage,
    editMessage,
    deleteMessage,
    replyToMessage,
  } = useChatMessages(senderId, receiverId);

  // ADD INCOMING PRIVATE MESSAGE

  const addIncomingMessage = useCallback(
    (newMessage) => {
      if (!newMessage) return;

      setMessages((previous) => {
        const newId = getMessageId(newMessage);

        if (
          newId &&
          previous.some(
            (item) => getMessageId(item) === newId
          )
        ) {
          return previous;
        }

        return [...previous, newMessage];
      });
    },
    [setMessages]
  );

  // UPDATE PRIVATE MESSAGE STATUS

  const updateMessageStatus = useCallback(
    (data) => {
      if (!data) return;

      const messageId = String(
        data.messageId ||
        data._id ||
        data.id ||
        ""
      );

      const status =
        data.status || data.messageStatus;

      if (!messageId || !status) return;

      setMessages((previous) =>
        previous.map((item) =>
          getMessageId(item) === messageId
            ? {
              ...item,
              status,
              messageStatus: status,
            }
            : item
        )
      );
    }, [setMessages]
  );
  // DECLARE BEFORE SOCKET USEEFFECT
  const updateMessageReactions = useCallback(
    (data) => {
      console.log("UPDATING MESSAGE REACTIONS:", data);

      if (
        !data?.messageId ||
        !Array.isArray(data.reactions)
      ) {
        console.error("Invalid reaction data:", data);
        return;
      }
      const messageId = String(data.messageId);
      if (data.groupId) {
        setGroupMessages((prev) =>
          prev.map((item) =>
            String(item._id || item.id) === messageId
              ? {
                ...item,
                reactions: data.reactions,
              }
              : item
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((item) =>
            getMessageId(item) === messageId
              ? {
                ...item,
                reactions: data.reactions,
              }
              : item
          )
        );
      }
    },
    [setMessages, setGroupMessages]
  );

  // SEND MESSAGE REACTION

  const handleReactToMessage = useCallback(
    (item, emoji) => {
      const messageId = getMessageId(item);

      if (!messageId || !senderId || !emoji) {
        console.error(
          "Reaction failed: missing messageId, senderId or emoji.",
          {
            messageId,
            senderId,
            emoji,
          }
        );
        return;
      }

      if (!socket.connected) {
        console.error(
          "Reaction failed: socket disconnected."
        );

        socket.connect();
        return;
      }

      const groupId = selectedGroup?._id
        ? String(selectedGroup._id)
        : "";

      const eventName = groupId
        ? "react-to-group-message"
        : "react-to-message";

      const payload = {
        messageId: String(messageId),
        userId: String(senderId),
        emoji,
        ...(groupId ? { groupId } : {}),
      };

      console.log(
        "SENDING REACTION:",
        eventName,
        payload
      );

      socket.emit(eventName, payload);
    },
    [senderId, selectedGroup?._id]
  );

  // REACTION SOCKET LISTENERS

  useEffect(() => {
    const handlePrivateReaction = (data) => {
      console.log(
        "PRIVATE REACTION RECEIVED FROM SERVER:",
        data
      );

      updateMessageReactions(data);
    };

    const handleGroupReaction = (data) => {
      console.log(
        "GROUP REACTION RECEIVED FROM SERVER:",
        data
      );

      updateMessageReactions(data);
    };

    const handlePrivateReactionError = (data) => {
      console.error(
        "PRIVATE REACTION ERROR:",
        data
      );
    };

    const handleGroupReactionError = (data) => {
      console.error(
        "GROUP REACTION ERROR:",
        data
      );
    };

    socket.on(
      "message-reaction-updated",
      handlePrivateReaction
    );

    socket.on(
      "group-message-reaction-updated",
      handleGroupReaction
    );

    socket.on(
      "reaction-error",
      handlePrivateReactionError
    );

    socket.on(
      "group-reaction-error",
      handleGroupReactionError
    );

    return () => {
      socket.off(
        "message-reaction-updated",
        handlePrivateReaction
      );

      socket.off(
        "group-message-reaction-updated",
        handleGroupReaction
      );

      socket.off(
        "reaction-error",
        handlePrivateReactionError
      );

      socket.off(
        "group-reaction-error",
        handleGroupReactionError
      );
    };
  }, [updateMessageReactions]);

  // DELETE MESSAGE FOR EVERYONE

  const markMessageDeleted = useCallback(
    (data) => {
      if (!data) return;

      const messageId = String(
        data.messageId ||
        data._id ||
        data.id ||
        ""
      );

      if (!messageId) return;

      setMessages((previous) =>
        previous.map((item) =>
          getMessageId(item) === messageId
            ? {
              ...item,
              isDeleted: true,
              deletedForEveryone: true,
              message: "This message was deleted",
              text: "This message was deleted",
            }
            : item
        )
      );
    },
    [setMessages]
  );

  // PRIVATE CHAT SOCKET HOOK

  const {
    onlineUsers,
    typingUser,
    isOnline,
    receiverStatus,
  } = useChatSocket({
    senderId,
    receiverId,
    addIncomingMessage,
    updateMessageStatus,
    markMessageDeleted,
  });

  // FETCH CONTACTS

  const fetchContacts = useCallback(async () => {
    if (!senderId) return;

    try {
      setLoadingContacts(true);

      const response = await API.get("/users");

      const users =
        response.data?.users ||
        response.data?.data ||
        [];

      setContacts(
        users.filter(
          (user) =>
            getId(user) !== String(senderId)
        )
      );
    } catch (err) {
      console.error("Contacts error:", err);
      setError("Unable to load contacts.");
    } finally {
      setLoadingContacts(false);
    }
  }, [senderId, setError]);

  // FETCH GROUPS

  const fetchGroups = useCallback(async () => {
    if (!senderId) return;

    try {
      setGroupsLoading(true);

      const response = await API.get(
        `/groups/user/${senderId}`,
        {
          params: {
            userId: senderId,
          },
        }
      );

      const list =
        response.data?.groups ||
        response.data?.data ||
        [];

      setGroups(
        Array.isArray(list) ? list : []
      );
    } catch (err) {
      console.error(
        "Fetch groups error:",
        err.response?.data || err.message
      );

      setGroups([]);
    } finally {
      setGroupsLoading(false);
    }
  }, [senderId]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  // FETCH GROUP MESSAGES

  const fetchGroupMessages = useCallback(
    async (groupId) => {
      if (!groupId || !senderId) return;

      try {
        setGroupLoading(true);

        const response = await API.get(
          `/groups/${groupId}/messages`,
          {
            params: {
              userId: senderId,
            },
          }
        );

        console.log(
          "GROUP MESSAGES API:",
          response.data
        );

        const receivedMessages =
          response.data?.messages ||
          response.data?.data?.messages ||
          response.data?.data ||
          [];

        const safeGroupMessages =
          Array.isArray(receivedMessages)
            ? receivedMessages
            : [];

        console.log(
          "GROUP CALL HISTORY:",
          safeGroupMessages.filter(
            (item) =>
              item.messageType === "call"
          )
        );

        setGroupMessages(safeGroupMessages);
      } catch (err) {
        console.error(
          "Fetch group messages error:",
          err.response?.data || err.message
        );

        setGroupMessages([]);
      } finally {
        setGroupLoading(false);
      }
    },
    [senderId]
  );

  // OPEN GROUP CHAT

  const handleGroupClick = (group) => {
    const groupId =
      group?._id ||
      group?.id ||
      group?.groupId;

    if (!groupId) {
      console.error("Group ID missing:", group);
      return;
    }

    setSelectedGroup({
      ...group,
      _id: String(groupId),
    });

    setReceiver(null);
    setMessages([]);
    setGroupMessages([]);
    setGroupMessage("");
    setMessageSearch("");
    setContactSearch("");
    setMessage("");
    setReplyingTo(null);
    setEditingMessage(null);
    setIsMobileSidebarOpen(false);

    fetchGroupMessages(String(groupId));
  };

  // JOIN AND LEAVE GROUP SOCKET ROOM


  useEffect(() => {
    const groupId = selectedGroup?._id;

    if (!groupId || !senderId) return;

    const selectedId = String(groupId);

    const joinGroup = () => {
      console.log("JOINING USER:", senderId);

      socket.emit("join", senderId, (response) => {
        if (!response?.success) {
          console.error("USER JOIN FAILED:", response);
          return;
        }

        console.log("USER JOIN SUCCESS:", response);

        socket.emit(
          "join-group",
          { groupId: selectedId },
          (groupResponse) => {
            console.log("GROUP JOIN RESPONSE:", groupResponse);
          }
        );
      });
    };

    if (socket.connected) {
      joinGroup();
    } else {
      socket.once("connect", joinGroup);
      socket.connect();
    }

    return () => {
      socket.off("connect", joinGroup);

      if (socket.connected) {
        socket.emit("leave-group", {
          groupId: selectedId,
        });
      }
    };
  }, [selectedGroup?._id, senderId]);


  // RECEIVE GROUP MESSAGES + CALL HISTORY

  useEffect(() => {
    if (!selectedGroup?._id) return;

    const selectedId = String(
      selectedGroup._id
    );

    const handleReceiveGroupMessage = (
      newMessage
    ) => {
      if (!newMessage?._id) return;

      const incomingGroupId = String(
        newMessage?.groupId?._id ||
        newMessage?.groupId ||
        newMessage?.group ||
        ""
      );

      if (incomingGroupId !== selectedId) {
        return;
      }

      console.log(
        "GROUP MESSAGE RECEIVED:",
        newMessage
      );

      setGroupMessages((previous) => {
        const incomingId = String(
          newMessage._id
        );

        const exists = previous.some(
          (item) =>
            String(item._id) === incomingId
        );

        let updated;

        if (exists) {
          updated = previous.map((item) =>
            String(item._id) === incomingId
              ? {
                ...item,
                ...newMessage,
              }
              : item
          );
        } else {
          updated = [
            ...previous,
            newMessage,
          ];
        }

        return updated.sort(
          (a, b) =>
            new Date(a.createdAt || 0) -
            new Date(b.createdAt || 0)
        );
      });

      const messageSenderId = String(
        newMessage?.senderId?._id ||
        newMessage?.senderId ||
        ""
      );

      if (
        messageSenderId !== String(senderId) &&
        newMessage.messageType !== "call"
      ) {
        socket.emit(
          "group-message-delivered",
          {
            messageId: newMessage._id,
          }
        );

        socket.emit(
          "group-message-seen",
          {
            messageId: newMessage._id,
          }
        );
      }
    };

    socket.on(
      "receive-group-message",
      handleReceiveGroupMessage
    );

    return () => {
      socket.off(
        "receive-group-message",
        handleReceiveGroupMessage
      );
    };
  }, [selectedGroup?._id, senderId]);

  // SEND GROUP MESSAGE

  const handleSendGroupMessage = (e) => {
    e?.preventDefault();

    const text = groupMessage.trim();
    const groupId = selectedGroup?._id;

    if (!groupId) {
      setError("Please select a group first.");
      return;
    }

    if (!text) return;

    if (!socket.connected) {
      setError(
        "Socket disconnected. Reconnecting..."
      );

      socket.connect();
      return;
    }

    socket.emit("send-group-message", {
      groupId: String(groupId),
      text,
    });

    setGroupMessage("");
  };

  // FETCH RECEIVER

  const fetchReceiver = useCallback(async () => {
    if (!receiverId) {
      setReceiver(null);
      return;
    }

    try {
      const response = await API.get(
        `/users/${receiverId}`
      );

      const user =
        response.data?.user ||
        response.data?.data ||
        response.data;

      setReceiver(user || null);
    } catch (err) {
      console.error("Receiver error:", err);

      const found = contacts.find(
        (contact) =>
          getId(contact) === String(receiverId)
      );

      setReceiver(found || null);
    }
  }, [receiverId, contacts]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  useEffect(() => {
    fetchReceiver();
  }, [fetchReceiver]);

  // UPDATE RECEIVER ONLINE STATUS

  useEffect(() => {
    setReceiver((previous) => {
      if (!previous) return previous;

      const nextLastSeen =
        receiverStatus.lastSeen ||
        previous.lastSeen;

      if (
        previous.isOnline === isOnline &&
        previous.lastSeen === nextLastSeen
      ) {
        return previous;
      }

      return {
        ...previous,
        isOnline,
        lastSeen: nextLastSeen,
      };
    });
  }, [isOnline, receiverStatus.lastSeen]);

  // SAFE PRIVATE MESSAGES

  const safeMessages = Array.isArray(messages)
    ? messages
    : [];

  // MESSAGE SEARCH

  const filteredMessages = safeMessages.filter(
    (item) => {
      if (!item) return false;

      const search = (
        messageSearch || ""
      )
        .toLowerCase()
        .trim();

      if (!search) return true;

      const text = (
        getMessageText(item) || ""
      ).toLowerCase();

      const fileName = (
        getAttachment(item)?.name || ""
      ).toLowerCase();

      const callType = (
        item.callType || ""
      ).toLowerCase();

      const callStatus = (
        item.callStatus || ""
      ).toLowerCase();

      return (
        text.includes(search) ||
        fileName.includes(search) ||
        callType.includes(search) ||
        callStatus.includes(search)
      );
    }
  );

  // CONTACT LAST MESSAGE

  const getContactLastMessage = (contact) => {
    const contactId = getId(contact);

    const contactMessages =
      safeMessages.filter((item) => {
        if (!item) return false;

        return (
          getSenderId(item) ===
          String(contactId) ||
          getId(
            item.receiverId?._id ||
            item.receiverId
          ) === String(contactId)
        );
      });

    if (!contactMessages.length) {
      return "No messages yet";
    }

    const lastMessage =
      contactMessages[
      contactMessages.length - 1
      ];

    if (
      lastMessage.deletedForEveryone ||
      lastMessage.isDeleted
    ) {
      return "🚫 This message was deleted";
    }

    return (
      getMessageText(lastMessage) ||
      getAttachment(lastMessage)?.name ||
      "Attachment"
    );
  };

  // OPEN PRIVATE CHAT

  const handleContactClick = (contact) => {
    const contactId = getId(contact);

    if (!contactId) return;

    if (selectedGroup?._id) {
      socket.emit("leave-group", {
        groupId: selectedGroup._id,
      });
    }

    setSelectedGroup(null);
    setGroupMessages([]);
    setGroupMessage("");
    setReceiver(null);
    setIsMobileSidebarOpen(false);
    setContactSearch("");
    setMessageSearch("");

    navigate(`/chat/${contactId}`);
  };

  // MESSAGE ACTIONS

  const handleMessageDoubleClick = (item) => {
    setSelectedMessage(item);
    setShowMessageMenu(true);
  };

  const closeMessageMenu = () => {
    setShowMessageMenu(false);
    setSelectedMessage(null);
  };

  const handleReply = (item) => {
    setReplyingTo(item);
    setEditingMessage(null);

    closeMessageMenu();

    setTimeout(() => {
      messageInputRef.current?.focus();
    }, 100);
  };

  const handleEdit = (item) => {
    if (
      getSenderId(item) !== String(senderId) ||
      item.isDeleted ||
      item.deletedForEveryone
    ) {
      return;
    }

    setEditingMessage(item);
    setReplyingTo(null);
    setMessage(getMessageText(item));

    closeMessageMenu();

    setTimeout(() => {
      messageInputRef.current?.focus();
    }, 100);
  };

  const handleDelete = async (
    item,
    deletedForEveryone = false
  ) => {
    try {
      await deleteMessage(
        getMessageId(item),
        deletedForEveryone
      );

      closeMessageMenu();
    } catch (err) {
      console.error(
        "Delete message error:",
        err
      );
    }
  };

  // SEND PRIVATE MESSAGE
  const handleSendMessage = async (event) => {
    event.preventDefault();

    const text = String(message ?? "").trim();

    if (!text || !receiverId) return;

    try {
      if (editingMessage) {
        await editMessage(
          getMessageId(editingMessage),
          text
        );
      } else if (replyingTo) {
        await replyToMessage(
          getMessageId(replyingTo),
          text
        );
      } else {
        await sendMessage(text);
      }

      setMessage("");
      setReplyingTo(null);
      setEditingMessage(null);

    } catch (err) {
      console.error("Message submit error:", err);
    }
  };

  // TYPING

  const handleTyping = (value) => {
    setMessage(value);

    if (
      !senderId ||
      !receiverId ||
      !socket.connected
    ) {
      return;
    }

    socket.emit("typing", {
      userId: senderId,
      receiverId,
    });

    clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stop-typing", {
        userId: senderId,
        receiverId,
      });
    }, 1000);
  };

  const stopTyping = () => {
    clearTimeout(typingTimeoutRef.current);

    if (
      senderId &&
      receiverId &&
      socket.connected
    ) {
      socket.emit("stop-typing", {
        userId: senderId,
        receiverId,
      });
    }
  };

  // SCROLL TO REPLIED MESSAGE

  const scrollToMessage = (messageId) => {
    if (!messageId) return;

    const element = document.getElementById(
      `message-${messageId}`
    );

    if (!element) return;

    element.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    element.classList.add(
      "highlight-message"
    );

    setTimeout(() => {
      element.classList.remove(
        "highlight-message"
      );
    }, 1800);
  };

  // IMAGE SELECT

  const handleImageSelect = (event) => {
    const files = Array.from(
      event.target.files || []
    );

    const validFiles = [];
    const previews = [];

    files.forEach((file) => {
      if (!file.type.startsWith("image/")) {
        setError(
          `${file.name} is not an image.`
        );
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setError(
          `${file.name} exceeds the 5 MB image limit.`
        );
        return;
      }

      validFiles.push(file);
      previews.push(
        URL.createObjectURL(file)
      );
    });

    setSelectedImages((previous) => [
      ...previous,
      ...validFiles,
    ]);

    setImagePreviews((previous) => [
      ...previous,
      ...previews,
    ]);

    event.target.value = "";
  };
  const handleAudioSend = async (audioFile) => {
    try {
      if (!audioFile) {
        console.error("Audio file not found");
        return null;
      }

      const formData = new FormData();

      formData.append("audio", audioFile);
      formData.append("senderId", senderId);
      formData.append("receiverId", receiverId);

      const response = await API.post(
        "/messages/upload-audio",
        formData
      );

      console.log("AUDIO UPLOAD SUCCESS:", response.data);
      console.log("Audio message data", JSON.stringify(response.data.data, null, 2));


      return response.data;
    } catch (err) {
      console.error(
        "AUDIO UPLOAD ERROR:",
        err.response?.status,
        err.response?.data || err.message
      );

      return null;
    }
  };

  // UPLOAD IMAGES

  const handleUploadImages = async () => {
    if (
      !selectedImages.length ||
      !senderId ||
      !receiverId
    ) {
      return;
    }

    try {
      setUploadingImage(true);
      setError("");

      for (const image of selectedImages) {
        const formData = new FormData();

        formData.append("image", image);
        formData.append("senderId", senderId);
        formData.append("receiverId", receiverId);

        if (replyingTo) {
          formData.append(
            "replyTo",
            getMessageId(replyingTo)
          );
        }

        const response = await API.post(
          "/messages/upload",
          formData,
          {
            headers: {
              "Content-Type":
                "multipart/form-data",
            },
          }
        );

        const saved =
          response.data?.data ||
          response.data?.message ||
          response.data;

        if (saved?._id) {
          setMessages((previous) => {
            const exists = previous.some(
              (item) =>
                getMessageId(item) ===
                getMessageId(saved)
            );

            return exists
              ? previous
              : [...previous, saved];
          });
        }
      }

      imagePreviews.forEach(
        URL.revokeObjectURL
      );

      setSelectedImages([]);
      setImagePreviews([]);
      setReplyingTo(null);
    } catch (err) {
      console.error(
        "Image upload error:",
        err
      );

      setError(
        err.response?.data?.message ||
        "Image upload failed."
      );
    } finally {
      setUploadingImage(false);
    }
  };

  // FILE SELECT

  const handleFileSelect = (event) => {
    const incomingFiles = Array.from(
      event.target.files || []
    );

    const validFiles = [];

    incomingFiles.forEach((file) => {
      const extension = `.${file.name
        .split(".")
        .pop()
        .toLowerCase()}`;

      if (!ALLOWED_FILES.includes(extension)) {
        setError(
          `${file.name}: File type is not allowed.`
        );
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        setError(
          `${file.name}: Maximum file size is 10 MB.`
        );
        return;
      }

      validFiles.push(file);
    });

    setSelectedFiles((previous) =>
      [...previous, ...validFiles].slice(0, 5)
    );

    event.target.value = "";
  };

  // UPLOAD FILES

  const handleUploadFiles = async () => {
    if (
      !selectedFiles.length ||
      !senderId ||
      !receiverId
    ) {
      return;
    }

    try {
      setUploadingFiles(true);
      setError("");

      const formData = new FormData();

      selectedFiles.forEach((file) => {
        formData.append("files", file);
      });

      formData.append("senderId", senderId);
      formData.append("receiverId", receiverId);

      if (replyingTo) {
        formData.append(
          "replyTo",
          getMessageId(replyingTo)
        );
      }

      const response = await API.post(
        "/messages/upload-multiple-files",
        formData,
        {
          headers: {
            "Content-Type":
              "multipart/form-data",
          },
        }
      );

      const savedMessages =
        response.data?.data ||
        response.data?.messages ||
        [];

      if (Array.isArray(savedMessages)) {
        setMessages((previous) => {
          const existingIds = new Set(
            previous.map(getMessageId)
          );

          return [
            ...previous,
            ...savedMessages.filter(
              (item) =>
                !existingIds.has(
                  getMessageId(item)
                )
            ),
          ];
        });
      } else {
        await fetchMessages();
      }

      setSelectedFiles([]);
      setReplyingTo(null);
    } catch (err) {
      console.error(
        "File upload error:",
        err
      );

      setError(
        err.response?.data?.message ||
        "File upload failed."
      );
    } finally {
      setUploadingFiles(false);
    }
  };

  // CLEANUP

  useEffect(() => {
    return () => {
      clearTimeout(
        typingTimeoutRef.current
      );

      imagePreviews.forEach(
        URL.revokeObjectURL
      );
    };
  }, [imagePreviews]);

  // DELETE GROUP

  const handleDeleteGroup = async () => {
    const groupId = selectedGroup?._id;

    if (!groupId) {
      setError("Please select a group.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${groupName}" and all its messages?`
    );

    if (!confirmed) return;

    try {
      setError("");

      const response = await API.delete(
        `/groups/${groupId}`,
        {
          data: {
            userId: senderId,
          },
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message ||
          "Unable to delete group."
        );
      }

      setGroups((previous) =>
        previous.filter(
          (group) =>
            String(group._id) !==
            String(groupId)
        )
      );

      setSelectedGroup(null);
      setGroupMessages([]);
      setGroupMessage("");

      await fetchGroups();

      alert("Group deleted successfully.");
    } catch (err) {
      console.error(
        "Delete group error:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to delete group."
      );
    }
  };

  // GROUP DELETED SOCKET LISTENER

  useEffect(() => {
    const handleGroupDeleted = (data) => {
      const deletedGroupId = String(
        data?.groupId || ""
      );

      if (!deletedGroupId) return;

      setGroups((previous) =>
        (
          Array.isArray(previous)
            ? previous
            : []
        ).filter(
          (group) =>
            String(group?._id) !==
            deletedGroupId
        )
      );

      setSelectedGroup((previous) => {
        if (
          String(previous?._id) ===
          deletedGroupId
        ) {
          setGroupMessages([]);
          setGroupMessage("");
          return null;
        }

        return previous;
      });
    };

    socket.on(
      "group-deleted",
      handleGroupDeleted
    );

    return () => {
      socket.off(
        "group-deleted",
        handleGroupDeleted
      );
    };
  }, []);

  // LOGIN CHECK RENDER

  if (!senderId) {
    return null;
  }
  const privateCallRef = useRef(null);

  // UI

  return (
    <div className="flex h-[calc(100vh-68px)] min-h-[550px] overflow-hidden bg-[#f8f7ff]
   p-3 md:p-5">
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      <div className="mx-auto flex h-full w-full max-w-full overflow-hidden rounded-3xl
     border border-[#eeeafd] bg-white shadow-soft">

        {/* SIDEBAR */}
        <div
          className={`fixed inset-y-0 left-0 z-50 w-[290px] transform bg-white 
          transition-transform duration-300 md:relative md:inset-auto md:z-0
           md:w-[320px] md:translate-x-0 ${isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
            }`}
        >
          <ChatSidebar
            contacts={contacts}
            groups={groups}
            receiverId={receiverId}
            selectedGroupId={selectedGroup?._id}
            onlineUsers={onlineUsers}
            loading={loadingContacts}
            groupsLoading={groupsLoading}
            search={contactSearch}
            setSearch={setContactSearch}
            getLastMessage={getContactLastMessage}
            onContactClick={handleContactClick}
            onGroupClick={handleGroupClick}
            onRefreshGroups={fetchGroups}
          />
        </div>

        {/* CHAT MAIN */}
        <main
          className={`relative flex min-w-0 flex-1 flex-col overflow-hidden ${theme.mode === "dark" ? "bg-slate-900" : "bg-[#faf9ff]"
            }`}
          style={{
            backgroundImage: theme.wallpaper
              ? `url("${theme.wallpaper}")`
              : "none",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          {selectedGroup ? (
            <>
              <ChatHeader
                isGroup={true}
                groupName={groupName}
                groupMembers={groupMembers}
                receiver={receiver}
                search={messageSearch}
                setSearch={setMessageSearch}
                onOpenSidebar={() => setIsMobileSidebarOpen(true)}
                theme={theme}
                onOpenTheme={() => setShowTheme(true)}
              />

              <GroupCall
                socket={socket}
                group={selectedGroup}
                groupId={selectedGroup._id}
                currentUserId={senderId}
                groupName={groupName}
                members={groupMembers}
              />

              <div className="flex justify-end px-5 py-2">
                <button
                  type="button"
                  onClick={handleDeleteGroup}
                  className="rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-50"
                >
                  Delete Group
                </button>
              </div>

              {error && (
                <div className="mx-5 flex items-center justify-between rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                  <span>{error}</span>
                  <button onClick={() => setError("")}>×</button>
                </div>
              )}

              <MessageList
                currentUserName={currentUserName}
                onMessageDoubleClick={handleMessageDoubleClick}
                onScrollToMessage={scrollToMessage}
                messages={groupMessages}
                loading={groupLoading}
                onReact={handleReactToMessage}
                senderId={senderId}
                isGroup={true}
                translatedMessages={translatedMessages} />

              <MessageInput
                message={groupMessage}
                setMessage={setGroupMessage}
                onSend={handleSendGroupMessage}
                sending={false}
                placeholder="Message to group..."
                allowedFiles={ALLOWED_FILES}
                imageInputRef={imageInputRef}
                fileInputRef={fileInputRef}
                onImageSelect={handleImageSelect}
                onFileSelect={handleFileSelect}
              />
            </>
          ) : !receiverId ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
              <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-[2rem] bg-lavender-100 text-5xl shadow-soft">
                💬
              </div>
              <h2 className="text-2xl font-bold text-slate-800">
                Welcome to Real-Time Chat
              </h2>
              <p className="mt-2 max-w-sm text-sm text-slate-500">
                Select a contact or group to start chatting.
              </p>
            </div>
          ) : (
            <>
              <ChatHeader
                receiver={receiver}
                isOnline={isOnline}
                typingUser={typingUser}
                search={messageSearch}
                setSearch={setMessageSearch}
                onOpenSidebar={() => setIsMobileSidebarOpen(true)}
                theme={theme}
                onOpenTheme={() => setShowTheme(true)}
                onVoiceCall={() => privateCallRef.current?.startVoiceCall()}
                onVideoCall={() => privateCallRef.current?.startVideoCall()}
              />

              <PrivateCall
                ref={privateCallRef}
                socket={socket}
                currentUser={{
                  id: senderId,
                  name: currentUserName,
                }}
                receiverId={receiverId}
                receiverName={receiver?.name || "contact"}
                contacts={contacts}
              />

              {error && (
                <div className="mx-5 flex items-center justify-between rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                  <span>{error}</span>
                  <button onClick={() => setError("")}>×</button>
                </div>
              )}

              <MessageList
                messages={filteredMessages}
                loading={loadingMessages}
                senderId={senderId}
                receiver={receiver}
                currentUserName={currentUserName}
                onMessageDoubleClick={handleMessageDoubleClick}
                onScrollToMessage={scrollToMessage}
                onReact={handleReactToMessage}
                isGroup={false}
                translatedMessages={translatedMessages} />

              {/* Keep your existing image preview, file preview,
                reply preview and edit preview JSX here.
                Replace their className values with Tailwind classes. */}

              {imagePreviews.length > 0 && (
                <div className="mx-5 mb-3 rounded-2xl border border-lavender-100 bg-white p-4 shadow-soft">
                  <strong className="text-sm text-slate-700">
                    Selected images
                  </strong>

                  <div className="mt-3 flex flex-wrap gap-3">
                    {imagePreviews.map((preview, index) => (
                      <div
                        className="relative h-20 w-20 overflow-hidden rounded-xl"
                        key={preview}
                      >
                        <img
                          src={preview}
                          alt="Preview"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/70 text-white"
                          onClick={() => {
                            URL.revokeObjectURL(imagePreviews[index]);
                            setImagePreviews((previous) =>
                              previous.filter((_, i) => i !== index)
                            );
                            setSelectedImages((previous) =>
                              previous.filter((_, i) => i !== index)
                            );
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleUploadImages}
                    disabled={uploadingImage}
                    className="mt-3 rounded-xl bg-lavender-600 px-4 py-2 text-sm font-semibold text-white hover:bg-lavender-700 disabled:opacity-50"
                  >
                    {uploadingImage ? "Uploading..." : "Send images"}
                  </button>
                </div>
              )}

              {selectedFiles.length > 0 && (
                <div className="mx-5 mb-3 rounded-2xl border border-lavender-100 bg-white p-4 shadow-soft">
                  <strong className="text-sm text-slate-700">
                    Selected files ({selectedFiles.length}/5)
                  </strong>

                  {selectedFiles.map((file, index) => (
                    <div
                      key={`${file.name}-${index}`}
                      className="mt-2 flex items-center justify-between rounded-xl bg-lavender-50 px-3 py-2 text-sm"
                    >
                      <span className="truncate text-slate-700">
                        📄 {file.name}
                      </span>
                      <button
                        type="button"
                        className="ml-3 text-red-500"
                        onClick={() =>
                          setSelectedFiles((previous) =>
                            previous.filter((_, i) => i !== index)
                          )
                        }
                      >
                        ×
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={handleUploadFiles}
                    disabled={uploadingFiles}
                    className="mt-3 rounded-xl bg-lavender-600 px-4 py-2 text-sm font-semibold text-white hover:bg-lavender-700 disabled:opacity-50"
                  >
                    {uploadingFiles ? "Uploading..." : "Send files"}
                  </button>
                </div>
              )}

              {replyingTo && (
                <div className="mx-5 mb-2 flex items-center justify-between rounded-xl border-l-4 border-lavender-500 bg-white px-4 py-3 shadow-sm">
                  <div className="min-w-0">
                    <strong className="text-xs text-lavender-700">
                      Replying to message
                    </strong>
                    <p className="truncate text-sm text-slate-600">
                      {getMessageText(replyingTo) ||
                        getAttachment(replyingTo)?.name ||
                        "Attachment"}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="ml-3 text-xl text-slate-400 hover:text-red-500"
                    onClick={() => setReplyingTo(null)}
                  >
                    ×
                  </button>
                </div>
              )}

              {editingMessage && (
                <div className="mx-5 mb-2 flex items-center justify-between rounded-xl border-l-4 border-amber-400 bg-white px-4 py-3 shadow-sm">
                  <div className="min-w-0">
                    <strong className="text-xs text-amber-600">
                      Edit message
                    </strong>
                    <p className="truncate text-sm text-slate-600">
                      {getMessageText(editingMessage)}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="ml-3 text-xl text-slate-400"
                    onClick={() => {
                      setEditingMessage(null);
                      setMessage("");
                    }}
                  >
                    ×
                  </button>
                </div>
              )}

              <MessageInput
                message={message}
                setMessage={handleTyping}
                onSend={handleSendMessage}
                onAudioSend={handleAudioSend}
                sending={sending || uploadingAudio}
                editingMessage={editingMessage}
                onImageSelect={handleImageSelect}
                onFileSelect={handleFileSelect}
                imageInputRef={imageInputRef}
                fileInputRef={fileInputRef}
                messageInputRef={messageInputRef}
                onStopTyping={stopTyping}
              />
            </>
          )}

          {showMessageMenu && selectedMessage && (
            <MessageActionMenu
              message={selectedMessage}
              isOwn={getSenderId(selectedMessage) === String(senderId)}
              onClose={closeMessageMenu}
              onReply={handleReply}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onTranslate={handleTranslate}
            />
          )}

          {/* TRANSLATION POPUP */}
          {showTranslate && translationMessage && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4">

              <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">

                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-800">
                    Translate Message
                  </h2>

                  <button
                    type="button"
                    onClick={() => {
                      setShowTranslate(false);
                      setTranslationMessage(null);
                      setTranslatedText("");
                    }}
                    className="text-2xl text-slate-400 hover:text-red-500"
                  >
                    ×
                  </button>
                </div>

                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Original Message
                </label>

                <div className="mb-5 rounded-xl bg-slate-100 p-4 text-sm text-slate-800">
                  {getMessageText(translationMessage)}
                </div>

                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Translate to
                </label>

                <select
                  value={targetLanguage}
                  onChange={(e) => setTargetLanguage(e.target.value)}
                  className="mb-5 w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-violet-500"
                >
                  <option value="gu">Gujarati</option>
                  <option value="hi">Hindi</option>
                  <option value="en">English</option>
                  <option value="fr">French</option>
                  <option value="es">Spanish</option>
                  <option value="de">German</option>
                  <option value="ja">Japanese</option>
                  <option value="ar">Arabic</option>
                  <option value="pt">Portuguese</option>
                  <option value="ru">Russian</option>
                </select>

                <button
                  type="button"
                  disabled={translating}
                  onClick={handleRunTranslation}
                  className="w-full rounded-xl bg-violet-600 py-3 font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                >
                  {translating ? "Translating..." : "Translate"}
                </button>

                {translatedText && (
                  <div className="mt-4 rounded-xl border border-violet-200 bg-violet-50 p-4">
                    <p className="mb-2 text-xs font-bold text-violet-700">
                      TRANSLATED MESSAGE
                    </p>
                    <p className="text-sm text-slate-800">
                      {translatedText}
                    </p>
                  </div>
                )}

              </div>
            </div>
          )}

          {showTheme && (
            <ChatTheme
              theme={theme}
              onUpdate={(newTheme) =>
                updateTheme(themeChatId, newTheme)
              }
              onClose={() => setShowTheme(false)}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default Chat;
