
const express = require("express");
const router = express.Router();

// ========================================
// CONTROLLERS
// ========================================
const {
    createMessage,
    chatUser,
    updateMessage,
    getChatHistory,
    deleteMessage,
    statsMessage,
    upload: uploadMessage,
    uploadFile,
    uploadMultipleFiles,
    replyToMessage,
} = require("../controllers/useMessage");

// ========================================
// FILE UPLOAD MIDDLEWARE
// ========================================
const {
    imageUpload,
    fileUpload,
    multipleFileUpload,
} = require("../Middleware/fileUpload");

// ========================================
// MESSAGE STATISTICS
// GET /api/messages/stats/summary
// ========================================
router.get("/stats/summary", statsMessage);

// ========================================
// CHAT HISTORY
// GET /api/messages/history/:userId/:receiverId
// ========================================
router.get("/history/:userId/:receiverId", getChatHistory);

// ========================================
// IMAGE UPLOAD
// POST /api/messages/upload
// ========================================
router.post(
    "/upload",
    imageUpload.single("image"),
    uploadMessage
);

// ========================================
// SINGLE FILE UPLOAD
// POST /api/messages/upload-file
// ========================================
router.post(
    "/upload-file",
    fileUpload.single("file"),
    uploadFile
);

// ========================================
// MULTIPLE FILE UPLOAD
// POST /api/messages/upload-multiple-files
// ========================================
router.post(
    "/upload-multiple-files",
    multipleFileUpload.array("files", 5),
    uploadMultipleFiles
);

// ========================================
// REPLY TO MESSAGE
// POST /api/messages/:messageId/reply
// ========================================
router.post("/:messageId/reply", replyToMessage);

// ========================================
// GET PRIVATE CHAT
// GET /api/messages/:user1/:user2
// ========================================
router.get("/:user1/:user2", chatUser);

// ========================================
// CREATE TEXT MESSAGE
// POST /api/messages
// ========================================
router.post("/", createMessage);

// ========================================
// UPDATE MESSAGE
// PUT /api/messages/:id
// ========================================
router.put("/:id", updateMessage);

// ========================================
// DELETE MESSAGE
// DELETE /api/messages/:id
// ========================================
router.delete("/:id", deleteMessage);

// ========================================
// EXPORT ROUTER
// ========================================
module.exports = router;
