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
      className="mb-1 w-full max-w-full cursor-pointer overflow-hidden rounded-xl border-l-4 border-violet-500 bg-violet-50 px-3 py-2 transition-all duration-200 hover:bg-violet-100"
      onClick={onClick}
      title="Go to original message"
      onKeyDown={(e)=>{
        if(e.key === "enter" || e.key === ""){
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      <div className="mb-1 flex items-center gap-2">
      <strong className="text-xs font-semibold">{replySender}</strong>
      </div>
      <p className="line-clamp-2 break-words text-xs leading-5 text-slate-600">{replyText}</p>
    </div>
  );
};

export default ReplyPreview;