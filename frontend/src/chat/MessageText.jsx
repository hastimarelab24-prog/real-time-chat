import React from "react";

const MessageText = ({ text }) => {
  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
  const parts = String(text || "").split(urlRegex);

  return (
    <span className="message-text">
      {parts.map((part, index) => {
        if (/^(https?:\/\/|www\.)/i.test(part)) {
          const href = part.startsWith("www.")
            ? `https://${part}`
            : part;

          return (
            <a
              key={index}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => event.stopPropagation()}
            >
              {part}
            </a>
          );
        }

        return <React.Fragment key={index}>{part}</React.Fragment>;
      })}
    </span>
  );
};

export default MessageText;