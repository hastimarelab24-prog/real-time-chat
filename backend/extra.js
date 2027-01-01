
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
  translatedMessages = {},
}) => {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages]);

  if (loading) {
    return (
      <section className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto bg-slate-50 p-5">
        <p className="text-sm text-slate-400">
          Loading messages...
        </p>
      </section>
    );
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    return (
      <section className="flex flex-1 items-center justify-center overflow-y-auto bg-slate-50 p-5">
        <p className="rounded-2xl border border-violet-100 bg-white px-6 py-3 text-sm text-slate-500 shadow-sm">
          No messages yet. Say hello!
        </p>
      </section>
    );
  }

  let previousDate = "";

  return (
    <section className="flex flex-1 flex-col overflow-y-auto bg-slate-50 px-3 py-5 sm:px-5 md:px-8">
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
          item.senderId || item.sender || item.userId;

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
              <div className="my-5 flex items-center justify-center">
                <span className="rounded-full border border-violet-100 bg-white px-4 py-1.5 text-xs font-medium text-slate-500 shadow-sm">
                  {formatDate(messageDate)}
                </span>
              </div>
            )}

            <div
              className={`mb-3 flex w-full ${
                isOwnMessage
                  ? "justify-end"
                  : "justify-start"
              }`}
            >
              <div
                className={`flex min-h-full max-w-[80%] flex-col sm:max-w-[75%] lg:max-w-[65%] ${
                  isOwnMessage
                    ? "items-end"
                    : "items-start"
                }`}
              >
                {isGroup && !isOwnMessage && (
                  <small className="mb-3 ml-2 text-xs font-semibold text-violet-700">
                    {senderName}
                  </small>
                )}

                {reply && (
                  <div className="mb-1 w-full">
                    <ReplyPreview
                      message={item}
                      currentUserId={senderId}
                      currentUserName={currentUserName}
                      receiver={receiver}
                      onClick={() =>
                        onScrollToMessage?.(replyId)
                      }
                    />
                  </div>
                )}

                <MessageBubble
                  item={item}
                  senderId={senderId}
                  onReact={onReact}
                  onDoubleClick={onMessageDoubleClick}
                  isGroup={isGroup}
                  translatedText={
                    translatedMessages[String(messageId)] || ""
                  }
                />
              </div>
            </div>
          </React.Fragment>
        );
      })}

      <div ref={bottomRef} />
    </section>
  );
};

export default MessageList;
