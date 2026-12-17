import React from "react";
import { getSenderId } from "../utils/chatUtils";

const MessageActionMenu = ({
  selectedMessage,
  senderId,
  onReply,
  onEdit,
  onDelete,
  onClose,
}) => {
  if (!selectedMessage) return null;

  const isMine =
    getSenderId(selectedMessage) === String(senderId);

  const isDeleted =
    selectedMessage.isDeleted ||
    selectedMessage.deletedForEveryone;

  return (
    <div className="message-menu-overlay" onClick={onClose}>
      <div
        className="message-action-menu"
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" onClick={() => onReply(selectedMessage)}>
          ↩ Reply
        </button>

        {isMine && !isDeleted && (
          <button type="button" onClick={() => onEdit(selectedMessage)}>
            ✏️ Edit
          </button>
        )}

        {!isDeleted && (
          <>
            <button
              type="button"
              onClick={() => onDelete(selectedMessage, false)}
            >
              🗑 Delete for me
            </button>

            {isMine && (
              <button
                type="button"
                onClick={() => onDelete(selectedMessage, true)}
              >
                🗑 Delete for everyone
              </button>
            )}
          </>
        )}

        <button type="button" onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
};

export default MessageActionMenu;