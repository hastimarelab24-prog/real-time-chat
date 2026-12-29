import React from "react";

const MessageText = ({ text }) => {
  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
  const parts = String(text || "").split(urlRegex);

  return (
    <span className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-800">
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
              className="break-all font-medium\ text-violet-600 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-violet-800"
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



