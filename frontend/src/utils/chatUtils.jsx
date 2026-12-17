export const SERVER_URL = window.location.origin;

export const getId = (contact) => {
  if (!contact) return "";

  if (typeof contact === "string") return contact;

  return contact._id || contact.id || contact.userId || contact._id?.$oid || "";
};

export const getSenderId = (message) =>
  getId(message?.senderId?._id || message?.senderId);

export const getReceiverId = (message) =>
  getId(message?.receiverId?._id || message?.receiverId);

export const getMessageId = (message) =>
  getId(message?._id || message?.id);

export const getMessageText = (message) =>
  message?.text || message?.message || "";

export const getUserName = (user) =>
  user?.name || user?.username || user?.email || "Unknown User";

export const getAttachment = (message) =>
  message?.attachment || {};

export const getFileUrl = (url) => {
  if (!url) return "#";

  if (url.startsWith("http")) return url;

  return `${SERVER_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

export const formatTime = (date) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  return parsedDate.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatDate = (date) => {
  const messageDate = new Date(date);
  const today = new Date();
  const yesterday = new Date();

  yesterday.setDate(today.getDate() - 1);

  if (messageDate.toDateString() === today.toDateString()) {
    return "Today";
  }

  if (messageDate.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }

  return messageDate.toLocaleDateString([], {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const formatLastSeen = (date) => {
  if (!date) return "Last seen unavailable";

  const lastSeenDate = new Date(date);

  if (Number.isNaN(lastSeenDate.getTime())) {
    return "Last seen unavailable";
  }

  const today = new Date();

  if (lastSeenDate.toDateString() === today.toDateString()) {
    return `Last seen today at ${formatTime(lastSeenDate)}`;
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  if (lastSeenDate.toDateString() === yesterday.toDateString()) {
    return `Last seen yesterday at ${formatTime(lastSeenDate)}`;
  }

  return `Last seen ${lastSeenDate.toLocaleString([], {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })}`;
};

export const getReplyId = (message) =>
  getId(
    message?.replyTo?._id ||
    message?.replyToId?._id ||
    message?.replyToId ||
    message?.replyTo
  );

export const getReplyMessage = (message) =>
  message?.replyTo && typeof message.replyTo === "object"
    ? message.replyTo
    : message?.replyMessage || null;