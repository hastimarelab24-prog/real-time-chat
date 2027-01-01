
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
  translatedText="",
  onDoubleClick,
  isGroup = false,
}) => {
  const [showActions, setShowActions] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  const isMine = getSenderId(item) === String(senderId);
  const attachment = getAttachment(item) || {};
  const messageType = item.messageType || "text";
  const isCall = messageType === "call";

  const reactions = Array.isArray(item.reactions)
    ? item.reactions
    : [];

  const canReact =
    !isCall &&
    !item.isDeleted &&
    !item.deletedForEveryone;

  const handleReaction = (emoji, event) => {
    event?.stopPropagation();

    if (!emoji || !item?._id) return;

    onReact?.(item, emoji);
    setShowPicker(false);
    setShowActions(false);
  };

  const handleEmojiPicker = (emojiData) => {
    handleReaction(emojiData.emoji);
  };

  const duration = Number(item.callDuration || 0);

  const callStatus = {
    ringing: "Calling...",
    accepted: "Call in progress",
    completed: `Completed · ${Math.floor(duration / 60)}m ${String(
      duration % 60
    ).padStart(2, "0")}s`,
    missed: "Missed call",
    rejected: "Rejected call",
    cancelled: "Cancelled call",
  };

  const renderCallContent = () => {
    const isVideo = item.callType === "video";

    const direction = isGroup
      ? "Group call"
      : isMine
        ? "Outgoing"
        : "Incoming";

    const status = callStatus[item.callStatus] || "Call";

    const failed = ["missed", "rejected", "cancelled"].includes(
      item.callStatus
    );

    return (
      <div className="flex min-w-[175px] items-center gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl ${failed
              ? "bg-red-100 text-red-600"
              : isMine
                ? "bg-white/20 text-white"
                : "bg-violet-100 text-violet-700"
            }`}
        >
          {isVideo ? "📹" : "📞"}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {isGroup ? "Group " : ""}
            {isVideo ? "Video Call" : "Voice Call"}
          </p>

          <p
            className={`mt-0.5 text-xs ${isMine ? "text-white/75" : "text-gray-500"
              }`}
          >
            {direction}
          </p>

          <p
            className={`mt-1 text-xs font-medium ${failed
                ? "text-red-500"
                : isMine
                  ? "text-white/90"
                  : "text-gray-700"
              }`}
          >
            {status}
          </p>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    if (item.isDeleted || item.deletedForEveryone) {
      return (
        <p className="text-sm italic text-gray-400">
          🚫 This message was deleted
        </p>
      );
    }

    if (isCall) {
      return renderCallContent();
    }

    if (
      messageType === "image" ||
      attachment.type?.startsWith("image/")
    ) {
      const imageUrl = getFileUrl(attachment.url);

      return (
        <div className="max-w-[260px]">
          <a href={imageUrl} target="_blank" rel="noreferrer">
            <img
              src={imageUrl}
              alt={attachment.name || "Chat attachment"}
              className="max-h-64 w-full rounded-xl object-cover"
            />
          </a>

          {attachment.name && (
            <p className="mt-1 break-all text-xs opacity-75">
              {attachment.name}
            </p>
          )}

          <a
            href={imageUrl}
            download={attachment.name || "image"}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-block text-xs underline"
          >
            ⬇ Download
          </a>
        </div>
      );
    }
    // AUDIO / VOICE MESSAGE
    if (
      messageType === "audio" ||
      attachment.type?.startsWith("audio/")
    ) {
      const audioUrl = getFileUrl(attachment.url);

      return (
        <div
          className="flex w-[220px] max-w-full flex-col gap-2"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-center gap-2">
            <span className="text-xl">🎤</span>

            <span className="text-sm font-semibold">
              Voice Message
            </span>
          </div>

          <audio
            src={audioUrl}
            controls
            preload="metadata"
            className="h-10 w-full"
          />

          {attachment.name && (
            <p className="break-all text-[10px] opacity-70">
              {attachment.name}
            </p>
          )}
        </div>
      );
    }

    if (messageType === "file" || attachment.url) {
      const fileUrl = getFileUrl(attachment.url);

      return (
        <div className="flex max-w-[260px] items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-xl">
            📄
          </div>

          <div className="min-w-0 flex-1">
            <p className="break-all text-sm font-semibold">
              {attachment.name || "Attached file"}
            </p>

            <p className="text-xs opacity-70">
              {attachment.size
                ? `${(attachment.size / 1024 / 1024).toFixed(2)} MB`
                : ""}
            </p>

            <div className="mt-1 flex gap-3 text-xs underline">
              <a href={fileUrl} target="_blank" rel="noreferrer">
                Open
              </a>

              <a
                href={fileUrl}
                download={attachment.name || "download"}
                target="_blank"
                rel="noreferrer"
              >
                Download
              </a>
            </div>
          </div>
        </div>
      );
    }

    return <MessageText text={getMessageText(item)} />;
  };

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
      id={`message-${item._id}`}
      className={`group relative w-fit max-w-[85%] sm:max-w-[75%] ${isMine ? "ml-auto" : "mr-auto"
        }`}
      onClick={(event) => {
        event.stopPropagation();

        if (!canReact) return;

        setShowActions((previous) => !previous);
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
      {/* Main message card */}
      <div
        className={`rounded-2xl shadow-sm ${isCall
            ? `min-w-[205px] max-w-[245px] border px-3 py-3 ${isMine
              ? "rounded-br-sm border-violet-600 bg-violet-600 text-white"
              : "rounded-bl-sm border-gray-200 bg-white text-gray-800"
            }`
            : `px-4 py-2.5 ${isMine
              ? "rounded-br-sm bg-violet-600 text-white"
              : "rounded-bl-sm border border-violet-100 bg-white text-gray-800"
            }`
          }`}
      >
        <div className="break-words text-sm leading-6">
          {renderContent()}
        </div>
        {translatedText && (
          <div className="mt-2 border-t border-current/10 pt-2">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide opacity-60">
              Translation
            </p>
            <p className="text-sm leading-6 break-words">
              {translatedText}
            </p>
          </div>
        )}

        {/* Message footer */}
        <div
          className={`mt-2 flex items-center justify-end gap-1.5 ${isCall
              ? "border-t border-current/10 pt-2"
              : ""
            }`}
        >
          {item.isEdited && !isCall && (
            <span className="text-[10px] opacity-60">
              edited
            </span>
          )}

          <span className="text-[10px] opacity-60">
            {formatTime(item.createdAt || item.updatedAt)}
          </span>

          {isMine && !item.isDeleted && !isCall && (
            <MessageStatus status={item.status} />
          )}
        </div>
      </div>

      {/* Existing reactions */}
      {Object.keys(groupedReactions).length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {Object.values(groupedReactions).map((reaction) => (
            <button
              key={reaction.emoji}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                handleReaction(reaction.emoji);
              }}
              className={`rounded-full border px-2 py-0.5 text-xs shadow-sm ${reaction.mine
                  ? "border-violet-400 bg-violet-100"
                  : "border-gray-200 bg-white"
                }`}
            >
              {reaction.emoji} {reaction.count}
            </button>
          ))}
        </div>
      )}

      {/* Quick reaction toolbar */}
      {showActions && canReact && (
        <div
          className={`absolute z-30 ${isMine ? "right-0" : "left-0"
            } top-full mt-2 flex items-center gap-1 rounded-full border border-gray-200 bg-white p-2 shadow-xl`}
          onClick={(event) => event.stopPropagation()}
        >
          {QUICK_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              title={`React ${emoji}`}
              onClick={() => handleReaction(emoji)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-lg transition hover:scale-125 hover:bg-violet-50"
            >
              {emoji}
            </button>
          ))}

          <button
            type="button"
            title="More emojis"
            onClick={() => setShowPicker((previous) => !previous)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-violet-600 hover:bg-violet-50"
          >
            +
          </button>
        </div>
      )}

      {/* Full emoji picker */}
      {showPicker && (
        <div
          className={`absolute z-50 top-full mt-12 ${isMine ? "right-0" : "left-0"
            }`}
          onClick={(event) => event.stopPropagation()}
        >
          <EmojiPicker
            onEmojiClick={handleEmojiPicker}
            height={350}
            width={300}
            lazyLoadEmojis
          />
        </div>
      )}
    </div>
  );
};

export default MessageBubble;
