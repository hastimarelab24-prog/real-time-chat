
import { useEffect, useState } from "react";
import socket from "../services/socket";

const useChatSocket = ({
  senderId,
  receiverId,
  addIncomingMessage,
  updateMessageStatus,
  markMessageDeleted,
}) => {
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUser, setTypingUser] = useState(false);

  const [receiverStatus, setReceiverStatus] = useState({
    isOnline: false,
    lastSeen: null,
  });

  useEffect(() => {
    if (!senderId) return;


    const joinSocket = () => {
      socket.emit("join", senderId, (response) => {
        if (!response?.success) {
          console.error(
            "Socket join failed:",
            response?.message || "Unknown error"
          );
          return;
        }

        console.log("USER SOCKET JOINED:", response.userId);

        if (receiverId) {
          socket.emit("join-chat", {
            userId: senderId,
            receiverId,
          });
        }
      });
    };


    const handleOnlineUsers = (users) => {
      if (!Array.isArray(users)) return;

      setOnlineUsers(
        users.map((user) =>
          String(user?._id || user?.id || user)
        )
      );
    };

    const handleUserStatus = (data) => {
      if (String(data?.userId) !== String(receiverId)) return;

      setReceiverStatus({
        isOnline: Boolean(data.isOnline),
        lastSeen: data.lastSeen || null,
      });
    };

    const handleIncoming = (message) => {
      console.log("LIVE MESSAGE RECEIVED:", message);

      const messageSender = String(
        message?.senderId?._id || message?.senderId || ""
      );

      const messageReceiver = String(
        message?.receiverId?._id || message?.receiverId || ""
      );

      const belongsToChat =
        (messageSender === String(senderId) &&
          messageReceiver === String(receiverId)) ||
        (messageSender === String(receiverId) &&
          messageReceiver === String(senderId));

      if (belongsToChat && typeof addIncomingMessage === "function") {
        addIncomingMessage(message);
      }
    };

    const handleMessageStatus = (data) => {
      if (typeof updateMessageStatus === "function") {
        updateMessageStatus(data);
      }
    };

    const handleMessageDeleted = (data) => {
      if (typeof markMessageDeleted === "function") {
        markMessageDeleted(data);
      }
    };

    const handleTyping = (data) => {
      if (String(data?.userId) === String(receiverId)) {
        setTypingUser(true);
      }
    };

    const handleStopTyping = (data) => {
      if (String(data?.userId) === String(receiverId)) {
        setTypingUser(false);
      }
    };

    socket.on("connect", joinSocket);
    socket.on("online-users", handleOnlineUsers);
    socket.on("user-status", handleUserStatus);
    socket.on("receiver-message", handleIncoming);
    socket.on("message-status", handleMessageStatus);
    socket.on("message-deleted", handleMessageDeleted);
    socket.on("typing", handleTyping);
    socket.on("stop-typing", handleStopTyping);

    if (!socket.connected) {
      socket.connect();
    } else {
      joinSocket();
    }

    return () => {
      socket.off("connect", joinSocket);
      socket.off("online-users", handleOnlineUsers);
      socket.off("user-status", handleUserStatus);
      socket.off("receive-message", handleIncoming);
      socket.off("message-status", handleMessageStatus);
      socket.off("message-deleted", handleMessageDeleted);
      socket.off("typing", handleTyping);
      socket.off("stop-typing", handleStopTyping);
    };
  }, [
    senderId,
    receiverId,
    addIncomingMessage,
    updateMessageStatus,
    markMessageDeleted,
  ]);

  const isOnline =
    onlineUsers.includes(String(receiverId)) ||
    receiverStatus.isOnline;

  return {
    socket,
    onlineUsers,
    typingUser,
    isOnline,
    receiverStatus,
  };
};

export default useChatSocket;
