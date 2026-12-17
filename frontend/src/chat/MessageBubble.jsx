
import React from "react";
import MessageText from "./MessageText";
import MessageStatus from "./MessageStatus";

import {
  getSenderId,
  getMessageText,
  getAttachment,
  getFileUrl,
  formatTime,
} from "../utils/chatUtils";

const MessageBubble = ({
  item,
  senderId,
  onDoubleClick,
  isGroup = false,
}) => {
  const isMine = getSenderId(item) === String(senderId);

  const attachment = getAttachment(item);
  const messageType = item.messageType || "text";

  const renderContent = () => {
    if (item.isDeleted || item.deletedForEveryone) {
      return (
        <div className="deleted-message">
          🚫 This message was deleted
        </div>
      );
    }

    if (messageType === "call") {
      const duration = Number(item.callDuration || 0);

      const statusText = {
        ringing: "Calling...",
        accepted: "Call in progress",
        completed: `Completed · ${Math.floor(duration / 60)}m ${String(
          duration % 60
        ).padStart(2, "0")}s`,
        missed: "Missed call",
        rejected: "Rejected call",
        cancelled: "Cancelled call",
      };

      return (
        <div className="call-history-card">
          <div className="call-history-icon">
            {item.callType === "video" ? "📹" : "📞"}
          </div>

          <div className="call-history-details">
            <strong>
              {isGroup ? "Group " : ""}
              {item.callType === "video"
                ? "Video Call"
                : "Voice Call"}
            </strong>

            <small>
              {isGroup
                ? "Group chat"
                : isMine
                  ? "Outgoing"
                  : "Incoming"}
            </small>

            <small>
              {statusText[item.callStatus] || "Call"}
            </small>
          </div>
        </div>
      );
    }

    if (
      messageType === "image" ||
      attachment.type?.startsWith("image/")
    ) {
      const imageUrl = getFileUrl(attachment.url);

      return (
        <div className="chat-image-wrapper">
          <a href={imageUrl} target="_blank" rel="noreferrer">
            <img
              src={imageUrl}
              alt={attachment.name || "Chat attachment"}
              className="chat-image"
            />
          </a>

          {attachment.name && (
            <div className="attachment-name">
              {attachment.name}
            </div>
          )}

          <a
            className="attachment-download"
            href={imageUrl}
            download={attachment.name || "image"}
            target="_blank"
            rel="noreferrer"
          >
            ⬇ Download
          </a>
        </div>
      );
    }

    if (messageType === "file" || attachment.url) {
      const fileUrl = getFileUrl(attachment.url);

      return (
        <div className="chat-file-wrapper">
          <div className="file-icon">📄</div>

          <div className="file-details">
            <strong>{attachment.name || "Attached file"}</strong>

            <small>
              {attachment.size
                ? `${(
                    attachment.size /
                    1024 /
                    1024
                  ).toFixed(2)} MB`
                : ""}
            </small>
          </div>

          <a href={fileUrl} target="_blank" rel="noreferrer">
            Open
          </a>

          <a
            href={fileUrl}
            download={attachment.name || "download"}
            target="_blank"
            rel="noreferrer"
          >
            ⬇
          </a>
        </div>
      );
    }

    return <MessageText text={getMessageText(item)} />;
  };

  return (
    <div
      className={`message-row ${
        isMine ? "sent-message" : "received-message"
      }`}
      id={`message-${item._id}`}
      onDoubleClick={() => onDoubleClick?.(item)}
    >
      <div className="message-bubble">
        <div className="message-content">
          {renderContent()}
        </div>

        <div className="message-footer">
          {item.isEdited && (
            <span className="edited-label">edited</span>
          )}

          <span className="message-time">
            {formatTime(item.createdAt || item.updatedAt)}
          </span>

          {isMine &&
            !item.isDeleted &&
            messageType !== "call" && (
              <MessageStatus status={item.status} />
            )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
