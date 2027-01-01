
import React from "react";
import {
  LuReply,
  LuPencil,
  LuTrash2,
  LuX,
  LuLanguages,
  LuShieldAlert,
} from "react-icons/lu";
import { getSenderId } from "../utils/chatUtils";

const MessageActionMenu = ({
  message,
  isOwn,
  senderId,
  onReply,
  onEdit,
  onTranslate,
  onDelete,
  onClose,
}) => {
  if (!message) return null;

  const isMine =
    typeof isOwn === "boolean"
      ? isOwn
      : getSenderId(message) === String(senderId);

  const isDeleted =
    message.isDeleted || message.deletedForEveryone;

  const isCall = message.messageType === "call";
  const messageText = typeof message.text === "string" ? message.text.trim() :""

  return (
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/30 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[280px] overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-2xl shadow-violet-200/50 animate-in fade-in zoom-in-95 duration-150"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <span className="text-sm font-bold text-slate-800">
            Message options
          </span>

          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-500"
          >
            <LuX size={17} />
          </button>
        </div>

        {/* Reply */}
        {!isDeleted && (
          <button
            type="button"
            onClick={() => onReply?.(message)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-violet-50 hover:text-violet-700"
          >
            <LuReply size={18} />
            Reply
          </button>
        )}

        {/* transalte  */}
        {!isDeleted && !isCall && messageText && (
          <button
            type="button"
            onClick={() => onTranslate?.(message)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-violet-50 hover:text-violet-700"
          >
            <LuLanguages size={18} />
            Translate message
          </button>
        )}
        {/* Edit */}
        {isMine && !isDeleted && !isCall && (
          <button
            type="button"
            onClick={() => onEdit?.(message)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-violet-50 hover:text-violet-700"
          >
            <LuPencil size={18} />
            Edit message
          </button>
        )}

        {/* Delete for me */}
        {!isDeleted && (
          <button
            type="button"
            onClick={() => onDelete?.(message, false)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-red-50 hover:text-red-600"
          >
            <LuTrash2 size={18} />
            Delete for me
          </button>
        )}

        {/* Delete for everyone */}
        {isMine && !isDeleted && (
          <button
            type="button"
            onClick={() => onDelete?.(message, true)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-red-500 transition hover:bg-red-50"
          >
            <LuShieldAlert size={18} />
            Delete for everyone
          </button>
        )}

        {/* Cancel */}
        <div className="border-t border-slate-100 p-2">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default MessageActionMenu;
