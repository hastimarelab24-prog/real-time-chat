import React from "react";

const MessageStatus = ({ status }) => {
  const currentStatus = String(status || "sent").toLowerCase();

  if (currentStatus === "read" || currentStatus === "seen") {
    return (
      <span className="ml-1 inline-flex items-center text-[13px] font-bold tracking-[-4px] text-blue-500" title="Seen">
        ✓✓
      </span>
    );
  }

  if (currentStatus === "delivered") {
    return (
      <span className="ml-1 inline-flex items-center text-[13px] font-bold tracking-[-4px] text-slate-400" title="Delivered">
        ✓✓
      </span>
    );
  }

  return (
    <span className="ml-1 inline-flex items-center text-[13px] font-semibold text-slate-400" title="Sent">
      ✓
    </span>
  );
};

export default MessageStatus;





