
import React, { useState } from "react";
import MessageText from "./MessageText";
import EmojiPicker from "emoji-picker-react";
import MessageStatus from "./MessageStatus";

import {
  getSenderId,
  getMessageText,
  getAttachment,
  getFileUrl,
  formatTime,
} from "../utils/chatUtils";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

const MessageBubble = ({
  item,
  senderId,
  onReact,
  onDoubleClick,
  isGroup = false,
}) => {
  const [showActions, setShowActions] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  const isMine = getSenderId(item) === String(senderId);
  const attachment = getAttachment(item) || {};
  const messageType = item.messageType || "text";

  const reactions = Array.isArray(item.reactions)
    ? item.reactions
    : [];

  const myReaction = reactions.find(
    (reaction) =>
      String(reaction.userId?._id || reaction.userId) ===
      String(senderId)
  );

  const canReact =
    messageType !== "call" &&
    !item.isDeleted &&
    !item.deletedForEveryone;

  // Select or remove reaction
  const handleReaction = (emoji, event) => {
    event?.stopPropagation();

    if (!emoji || !item?._id) return;

    console.log("SELECTED EMOJI:", emoji);
    console.log("MESSAGE ID:", item._id);

    onReact?.(item, emoji);

    setShowPicker(false);
    setShowActions(false);
  };

  // Message content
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
                ? `${(attachment.size / 1024 / 1024).toFixed(2)} MB`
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

  // Group reactions by emoji
  const groupedReactions = reactions.reduce((result, reaction) => {
    const emoji = reaction.emoji;
    if (!emoji) return result;

    if (!result[emoji]) {
      result[emoji] = {
        emoji,
        count: 0,
        mine: false,
      };
    }

    result[emoji].count += 1;

    const reactionUserId = String(
      reaction.userId?._id || reaction.userId
    );

    if (reactionUserId === String(senderId)) {
      result[emoji].mine = true;
    }

    return result;
  }, {});

  return (
    <div
      className={`message-row ${isMine ? "sent-message" : "received-message"
        }`}
      id={`message-${item._id}`}
    >
      <div
        className="message-bubble"
        onClick={(event) => {
          event.stopPropagation();

          if (!canReact) return;

          setShowActions(true);
          setShowPicker(false);
        }}
        onDoubleClick={(event) => {
          event.preventDefault();
          event.stopPropagation();

          setShowActions(false);
          setShowPicker(false);

          onDoubleClick?.(item);
        }}
      >
        {/* Message content */}
        <div className="message-content">
          {renderContent()}
        </div>

        {/* Message footer */}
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

        {/* WhatsApp-style reaction area */}
        {canReact && (
          <div
            className="message-reactions-area"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Quick emoji bar */}
            {showActions && (
              <div className="quick-reactions">
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className={`quick-reaction ${myReaction?.emoji === emoji ? "active" : ""
                      }`}
                    onClick={(event) =>
                      handleReaction(emoji, event)
                    }
                    title={`React ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}

                <button
                  type="button"
                  className="reaction-add-button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setShowPicker((previous) => !previous);
                  }}
                  title="More reactions"
                >
                  +
                </button>
              </div>
            )}

            {/* Full emoji picker */}
            {showPicker && (
              <div
                className="emoji-picker-container"
                onClick={(event) => event.stopPropagation()}
              >
                <EmojiPicker
                  onEmojiClick={(emojiData) =>
                    handleReaction(emojiData.emoji)
                  }
                  height={300}
                  width={300}
                  previewConfig={{ showPreview: false }}
                />
              </div>
            )}

            {/* Selected reactions only */}
            {Object.keys(groupedReactions).length > 0 && (
              <div className="reaction-counts">
                {Object.values(groupedReactions).map((reaction) => (
                  <button
                    type="button"
                    key={reaction.emoji}
                    className={`reaction-count ${reaction.mine ? "my-reaction" : ""
                      }`}
                    title={`${reaction.count} reaction(s)`}
                    onClick={(event) =>
                      handleReaction(reaction.emoji, event)
                    }
                  >
                    <span>{reaction.emoji}</span>
                    <span>{reaction.count}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;
