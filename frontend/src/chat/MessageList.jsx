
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
      <section className="messages-container">
        <p className="empty-text">Loading messages...</p>
      </section>
    );
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    return (
      <section className="messages-container">
        <p className="empty-text">
          No messages yet. Say hello!
        </p>
      </section>
    );
  }

  let previousDate = "";

  return (
    <section className="messages-container">
      {messages.map((item, index) => {
        if (!item) return null;

        const messageId = getMessageId(item);

        const messageDate =
          item.createdAt || item.updatedAt;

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
              className={`message-list-item ${
                isOwnMessage
                  ? "my-message-item"
                  : "other-message-item"
              }`}
            >
              {isGroup && !isOwnMessage && (
                <small className="group-sender-name">
                  {senderName}
                </small>
              )}

              {reply && (
                <ReplyPreview
                  message={item}
                  currentUserId={senderId}
                  currentUserName={currentUserName}
                  receiver={receiver}
                  onClick={() =>
                    onScrollToMessage?.(replyId)
                  }
                />
              )}

              <MessageBubble
                item={item}
                senderId={senderId}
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
