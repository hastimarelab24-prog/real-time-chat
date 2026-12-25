import React, { useRef, useState } from "react";
import EmojiPicker from "emoji-picker-react";

const MessageInput = ({
  message,
  setMessage,
  onSend,
  sending = false,
  editingMessage,
  onImageSelect,
  onFileSelect,
  imageInputRef,
  fileInputRef,
  allowedFiles = [],
  placeholder,
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const inputRef = useRef(null);

  // Always use a string inside the input
  const messageText = typeof message === "string" ? message : "";
  const isEmpty = messageText.trim().length === 0;

  const handleEmojiClick = (emojiData) => {
    const input = inputRef.current;
    if (!input) {
      setMessage?.((prev) => (typeof prev === "string" ? prev : "") + emojiData.emoji);
      return;
    }

    // Insert emoji at cursor position
    const start = input.selectionStart ?? messageText.length;
    const end = input.selectionEnd ?? messageText.length;
    const updatedText =
      messageText.substring(0, start) +
      emojiData.emoji +
      messageText.substring(end);

    setMessage?.(updatedText);

    // Restore focus and move cursor after inserted emoji
    setTimeout(() => {
      input.focus();
      const newCursorPos = start + emojiData.emoji.length;
      input.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = messageText.trim();
    if (!text || sending) return;
    try {
      await onSend?.(e);
      setMessage?.("");
      setShowPicker(false);
    } catch (err) {
      console.error("message send failed", err);

    }


  };

  return (
    <div className="relative border-t border-[#eeeafd]  bg-white px-3  md:px-5 ">
      {showPicker && (
        <div className="absolute bottom-14 left-0 z-10">
          <EmojiPicker onEmojiClick={handleEmojiClick} />
        </div>
      )}

      <form className="flex items-center gap-2 rounded-2xl bg-[#f6f4fc] " onSubmit={handleSubmit}>
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={onImageSelect}
        />

        <input
          ref={fileInputRef}
          type="file"
          accept={allowedFiles.join(",")}
          hidden
          onChange={onFileSelect}
        />

        <button
          type="button"
          onClick={() => setShowPicker((prev) => !prev)}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-xl text-xl text-slate-500 hover:bg-white  "
        >
          😊
        </button>

        <button
          type="button"
          onClick={() => imageInputRef?.current?.click()}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-xl text-lg text-slate-500 hover:bg-white"

        >
          🖼️
        </button>

        <button
          type="button"
          onClick={() => fileInputRef?.current?.click()}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-xl text-lg text-slate-500 hover:bg-white"

        >
          📎
        </button>

        <input
          ref={inputRef}
          type="text"
          placeholder={
            placeholder ||
            (editingMessage ? "Edit your message..." : "Type a message...")
          }
          value={messageText}
          onChange={(e) => setMessage?.(e.target.value)}
          className="min-w-5 flex-1 bg-transparent px-2 text-sm text-slate-700 outline-none placeholder:text-slate-400"
        />

        <button type="submit" disabled={isEmpty || sending}
        className="flex h-8 shrink-0 items-center justify-center rounded-xl bg-lavender-600 px-5 text-sm font-semibold text-white shadow-lavender-100 transition hover:bg-lavender-700 ">
          {sending ? "Sending..." : editingMessage ? "Update" : "Send"}
        </button>
      </form>
    </div>
  );
};

export default MessageInput;
