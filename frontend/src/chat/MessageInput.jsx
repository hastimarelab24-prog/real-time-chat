
import React, { useRef, useState, useEffect } from "react";
import EmojiPicker from "emoji-picker-react";

const MessageInput = ({
  message,
  setMessage,
  onSend,
  onAudioSend,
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
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [duration, setDuration] = useState(0);

  const inputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const messageText = typeof message === "string" ? message : "";
  const isEmpty = messageText.trim().length === 0;

  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const handleEmojiClick = (emojiData) => {
    const input = inputRef.current;

    if (!input) {
      setMessage?.((prev) => (typeof prev === "string" ? prev : "") + emojiData.emoji);
      return;
    }

    const start = input.selectionStart ?? messageText.length;
    const end = input.selectionEnd ?? messageText.length;

    const updatedText =
      messageText.substring(0, start) +
      emojiData.emoji +
      messageText.substring(end);

    setMessage?.(updatedText);

    setTimeout(() => {
      input.focus();
      const cursor = start + emojiData.emoji.length;
      input.setSelectionRange(cursor, cursor);
    }, 0);
  };

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        alert("Audio recording is not supported in this browser.");
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));

        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };

      recorder.start();
      setDuration(0);
      setRecording(true);

      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      console.error("Microphone error:", error);
      alert("Please allow microphone permission to record audio.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }

    clearInterval(timerRef.current);
    setRecording(false);
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }

    clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());

    setRecording(false);
    setAudioBlob(null);
    setAudioUrl("");
    setDuration(0);
  };

  const sendAudio = async () => {
    if (!audioBlob || !onAudioSend || sending) return;

    try {
      const extension = audioBlob.type.includes("mp4") ? "m4a" : "webm";

      const audioFile = new File(
        [audioBlob],
        `voice-message-${Date.now()}.${extension}`,
        { type: audioBlob.type }
      );

      await onAudioSend(audioFile);

      setAudioBlob(null);
      setAudioUrl("");
      setDuration(0);
    } catch (error) {
      console.error("Audio send failed:", error);
    }
  };

  const formatDuration = (seconds) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;

    return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!messageText.trim() || sending) return;

    try {
      await onSend?.(e);
      setMessage?.("");
      setShowPicker(false);
    } catch (error) {
      console.error("Message send failed:", error);
    }
  };

  return (
    <div className="relative border-t border-[#eeeafd] bg-white px-3 py-3 md:px-5">

      {showPicker && (
        <div className="absolute bottom-16 left-2 z-50">
          <EmojiPicker onEmojiClick={handleEmojiClick} />
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 rounded-2xl bg-[#f6f4fc] p-2"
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
          onClick={() => setShowPicker((prev) => !prev)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xl text-slate-500 hover:bg-white"
        >
          😊
        </button>

        <button
          type="button"
          onClick={() => imageInputRef?.current?.click()}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg text-slate-500 hover:bg-white"
        >
          🖼️
        </button>

        <button
          type="button"
          onClick={() => fileInputRef?.current?.click()}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg text-slate-500 hover:bg-white"
        >
          📎
        </button>

        {recording ? (
          <div className="flex flex-1 items-center gap-3">
            <span className="h-3 w-3 animate-pulse rounded-full bg-red-500" />
            <span className="text-sm font-semibold text-red-500">
              Recording {formatDuration(duration)}
            </span>

            <button
              type="button"
              onClick={stopRecording}
              className="ml-auto rounded-lg bg-red-500 px-3 py-2 text-sm 
              font-semibold text-white"
            >
              Stop
            </button>

            <button
              type="button"
              onClick={cancelRecording}
              className="rounded-lg px-2 py-2 text-sm text-slate-500 hover:bg-white"
            >
              Cancel
            </button>
          </div>
        ) : audioBlob ? (
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <audio src={audioUrl} controls className="h-9 min-w-0 flex-1" />

            <button
              type="button"
              onClick={cancelRecording}
              className="rounded-lg px-2 py-2 text-slate-500 hover:bg-white"
            >
              ✕
            </button>

            <button
              type="button"
              onClick={sendAudio}
              disabled={sending || !onAudioSend}
              className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Send
            </button>
          </div>
        ) : (
          <>
            <input
              ref={inputRef}
              type="text"
              placeholder={
                placeholder ||
                (editingMessage ? "Edit your message..." : "Type a message...")
              }
              value={messageText}
              onChange={(e) => setMessage?.(e.target.value)}
              className="min-w-0 flex-1 bg-transparent px-2 text-sm text-slate-700 outline-none placeholder:text-slate-400"
            />

            {isEmpty && !editingMessage ? (
              <button
                type="button"
                onClick={startRecording}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-600 text-xl text-white shadow-md transition hover:bg-violet-700"
                title="Record voice message"
              >
                🎤
              </button>
            ) : (
              <button
                type="submit"
                disabled={isEmpty || sending}
                className="flex h-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
              >
                {sending ? "Sending..." : editingMessage ? "Update" : "Send"}
              </button>
            )}
          </>
        )}
      </form>
    </div>
  );
};

export default MessageInput;
  