const express = require("express");
const router = express.Router();

const {
  createMessage,
  chatUser,
  updateMessage,
  getChatHistory,
  deleteMessage,
  statsMessage,
  upload: uploadMessage,
  uploadFile,
  uploadAudio,
  uploadMultipleFiles,
  replyToMessage,
} = require("../controllers/useMessage");

const {
  imageUpload,
  fileUpload,
  multipleFileUpload,
  audioUpload,
} = require("../Middleware/fileUpload");

// Message statistics
router.get("/stats/summary", statsMessage);

// Private chat history
router.get("/history/:userId/:receiverId", getChatHistory);

// Image upload
router.post("/upload", imageUpload.single("image"), uploadMessage);

// Single file upload
router.post("/upload-file", fileUpload.single("file"), uploadFile);

// Audio upload
router.post("/upload-audio", audioUpload.single("audio"), uploadAudio);

// Multiple files upload
router.post(
  "/upload-multiple-files",
  multipleFileUpload.array("files", 5),
  uploadMultipleFiles
);

// Reply to message
router.post("/:messageId/reply", replyToMessage);

// Get private chat
router.get("/:user1/:user2", chatUser);

// Create text message
router.post("/", createMessage);

// Update message
router.put("/:id", updateMessage);

// Delete message
router.delete("/:id", deleteMessage);

module.exports = router;