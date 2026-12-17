
import { useState, useEffect, useCallback } from "react";
import API from "../services/api";

const getMessageList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.messages)) return data.messages;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.messages)) return data.data.messages;
  return [];
};

const getSingleMessage = (data) => {
  if (!data) return null;
  if (data._id || data.id) return data;
  if (data.data?._id || data.data?.id) return data.data;
  if (data.message?._id || data.message?.id) return data.message;
  if (data.data?.message?._id || data.data?.message?.id) {
    return data.data.message;
  }
  return null;
};

const useChatMessages = (senderId, receiverId) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // FETCH PRIVATE CHAT
  const fetchMessages = useCallback(async () => {
    if (!senderId || !receiverId) {
      setMessages([]);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await API.get(
        `/messages/history/${senderId}/${receiverId}`
      );

      const list = getMessageList(res.data);
      setMessages(list);
    } catch (err) {
      console.error(
        "Fetch messages error:",
        err.response?.data || err.message
      );
      setError(
        err.response?.data?.message || "Unable to load messages."
      );
    } finally {
      setLoading(false);
    }
  }, [senderId, receiverId]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // ADD MESSAGE WITHOUT DUPLICATES
  const addMessage = useCallback((newMessage) => {
    if (!newMessage) return;

    setMessages((previous) => {
      const safePrevious = Array.isArray(previous) ? previous : [];
      const newId = String(newMessage._id || newMessage.id || "");

      if (
        newId &&
        safePrevious.some(
          (item) => String(item?._id || item?.id || "") === newId
        )
      ) {
        return safePrevious;
      }

      return [...safePrevious, newMessage];
    });
  }, []);

  // SEND MESSAGE
  const sendMessage = async (text, replyToId = null) => {
    const cleanText = typeof text === "string" ? text.trim() : "";

    if (!senderId || !receiverId || !cleanText) return null;

    try {
      setSending(true);
      setError("");

      const res = await API.post("/messages", {
        senderId,
        receiverId,
        text: cleanText,
        replyToId,
      });

      const newMessage = getSingleMessage(res.data);

      if (newMessage) addMessage(newMessage);
      else await fetchMessages();

      return newMessage;
    } catch (err) {
      console.error("Send message error:", err);
      setError(
        err.response?.data?.message || "Unable to send message."
      );
      throw err;
    } finally {
      setSending(false);
    }
  };

  // EDIT MESSAGE
  const editMessage = async (messageId, text) => {
    try {
      const res = await API.put(`/messages/${messageId}`, { text });
      const updatedMessage = getSingleMessage(res.data);

      if (updatedMessage) {
        setMessages((previous) =>
          previous.map((item) =>
            String(item._id || item.id) === String(messageId)
              ? updatedMessage
              : item
          )
        );
      } else {
        await fetchMessages();
      }

      return updatedMessage;
    } catch (err) {
      console.error("Edit message error:", err);
      setError(
        err.response?.data?.message || "Unable to edit message."
      );
      throw err;
    }
  };

  // DELETE MESSAGE
  const deleteMessage = async (messageId, deletedForEveryone = false) => {
    try {
      const res = await API.delete(`/messages/${messageId}`, {
        data: { userId: senderId, deletedForEveryone },
      });

      if (deletedForEveryone) {
        setMessages((previous) =>
          previous.map((item) =>
            String(item._id || item.id) === String(messageId)
              ? {
                  ...item,
                  text: "",
                  attachment: null,
                  deletedForEveryone: true,
                  isDeleted: true,
                }
              : item
          )
        );
      } else {
        setMessages((previous) =>
          previous.filter(
            (item) => String(item._id || item.id) !== String(messageId)
          )
        );
      }

      return res.data;
    } catch (err) {
      console.error("Delete message error:", err.res?.status);
      console.error("delete message response",err.res?.data);
      console.error("delete message url",err.config?.url);
      
      setError(
        err.response?.data?.message || "Unable to delete message."
      );
      throw err;
    }
  };

  // REPLY
  const replyToMessage = async (messageId, text) => {
    try {
      setSending(true);
      setError("");

      const res = await API.post(`/messages/${messageId}/reply`, {
        senderId,
        receiverId,
        text,
      });

      const reply = getSingleMessage(res.data);

      if (reply) addMessage(reply);
      else await fetchMessages();

      return reply;
    } catch (err) {
      console.error("Reply error:", err);
      setError(
        err.response?.data?.message || "Unable to send reply."
      );
      throw err;
    } finally {
      setSending(false);
    }
  };

  return {
    messages,
    setMessages,
    loading,
    sending,
    error,
    setError,
    fetchMessages,
    addMessage,
    sendMessage,
    editMessage,
    deleteMessage,
    replyToMessage,
  };
};

export default useChatMessages;
