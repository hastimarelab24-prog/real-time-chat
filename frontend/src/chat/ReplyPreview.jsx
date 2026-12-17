import React from "react";
import {
  getMessageText,
  getAttachment,
  getSenderId,
  getUserName,
} from "../utils/chatUtils";

const ReplyPreview = ({
  message,
  currentUserId,
  currentUserName,
  receiver,
  onClick,
}) => {
  const reply =
    message?.replyTo && typeof message.replyTo === "object"
      ? message.replyTo
      : message?.replyMessage || null;

  if (!reply && !message?.replyToId) return null;

  const replyText = reply
    ? getMessageText(reply) ||
      getAttachment(reply).name ||
      "Attachment"
    : "Original message";

  const replySender = reply
    ? getSenderId(reply) === String(currentUserId)
      ? currentUserName
      : getUserName(receiver)
    : "Original message";

  return (
    <div
      className="reply-preview"
      onClick={onClick}
      title="Go to original message"
    >
      <strong>{replySender}</strong>
      <p>{replyText}</p>
    </div>
  );
};

export default ReplyPreview;