import React from "react";

const MessageStatus = ({ status }) => {
  const currentStatus = String(status || "sent").toLowerCase();

  if (currentStatus === "read" || currentStatus === "seen") {
    return (
      <span className="message-status read" title="Seen">
        ✓✓
      </span>
    );
  }

  if (currentStatus === "delivered") {
    return (
      <span className="message-status delivered" title="Delivered">
        ✓✓
      </span>
    );
  }

  return (
    <span className="message-status sent" title="Sent">
      ✓
    </span>
  );
};

export default MessageStatus;