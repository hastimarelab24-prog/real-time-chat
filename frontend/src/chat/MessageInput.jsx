
import React from "react";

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
  // Always use a string inside the input.
  const messageText =
    typeof message === "string" ? message : "";

  const isEmpty = messageText.trim().length === 0;

  const handleSubmit = (e) => {
    e.preventDefault();

    if (isEmpty || sending) return;

    onSend?.(e);
  };

  return (
    <form
      className="message-input-area"
      onSubmit={handleSubmit}
    >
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
        onClick={() => imageInputRef?.current?.click()}
      >
        Image
      </button>

      <button
        type="button"
        onClick={() => fileInputRef?.current?.click()}
      >
        Attach
      </button>

      <input
        type="text"
        placeholder={
          placeholder ||
          (editingMessage
            ? "Edit your message..."
            : "Type a message...")
        }
        value={messageText}
        onChange={(e) => setMessage?.(e.target.value)}
      />

      <button
        type="submit"
        disabled={isEmpty || sending}
      >
        {sending ? "Sending..." : editingMessage ? "Update" : "Send"}
      </button>
    </form>
  );
};

export default MessageInput;
