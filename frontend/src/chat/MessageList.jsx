
import React, { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";
import ReplyPreview from "./ReplyPreview";

import {
  getMessageId,
  getReplyId,
  getReplyMessage,
  formatDate,
} from "../utils/chatUtils";

const MessageList = ({
  messages = [],
  loading = false,
  senderId,
  receiver,
  onReact,
  currentUserName,
  onMessageDoubleClick,
  onScrollToMessage,
  isGroup = false,
}) => {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  if (loading) {
    return (
      <section className="flex flex-1 items-center justify-center overflow-y-auto p-5">
        <p className="text-sm text-slate-400">Loading messages...</p>
      </section>
    );
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    return (
      <section className="flex flex-1 items-center justify-center overflow-y-auto p-5">
        <p className="rounded-xl bg-white px-5 py-3 text-sm text-slate-400 shadow-sm">
          No messages yet. Say hello!
        </p>
      </section>
    );
  }

  let previousDate = "";

  return (
    <section className="flex flex-1 flex-col overflow-y-auto px-3 py-5 md:px-8sages-container">
      {messages.map((item, index) => {
        if (!item) return null;

        const messageId = getMessageId(item);

        const messageDate = item.createdAt || item.updatedAt;

        const currentDate = messageDate
          ? new Date(messageDate).toDateString()
          : "";

        const showDate =
          currentDate && currentDate !== previousDate;

        previousDate = currentDate;

        const rawSender =
          item.senderId ||
          item.sender ||
          item.userId;

        const messageSenderId =
          rawSender?._id ||
          rawSender?.id ||
          rawSender?.userId ||
          rawSender;

        const isOwnMessage =
          String(messageSenderId) === String(senderId);

        const senderName =
          rawSender?.fullName ||
          rawSender?.name ||
          rawSender?.username ||
          rawSender?.email ||
          "Member";

        const reply = getReplyMessage(item);
        const replyId = getReplyId(item);

        return (
          <React.Fragment key={messageId || index}>
            {showDate && (
              <div className="date-separator">
                <span>{formatDate(messageDate)}</span>
              </div>
            )}

          <div
  className={`mb-4 flex w-full flex-col ${
    isOwnMessage ? "items-end" : "items-start"
  }`}
>
              {isGroup && !isOwnMessage && (
                <small className="mb-1 block text-xs font-semibold text-lavender-700">
                  {senderName}
                </small>
              )}

              {reply && (
                <ReplyPreview
                  message={item}
                  currentUserId={senderId}
                  currentUserName={currentUserName}
                  receiver={receiver}
                  onClick={() => onScrollToMessage?.(replyId)}
                />
              )}

              <MessageBubble
                item={item}
                senderId={senderId}
                onReact={onReact}
                onDoubleClick={onMessageDoubleClick}
                isGroup={isGroup}
              />
            </div>
          </React.Fragment>
        );
      })}

      <div ref={bottomRef} />
    </section>
  );
};

export default MessageList;
