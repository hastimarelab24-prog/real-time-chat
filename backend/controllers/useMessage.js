
const Message = require("../module/message");
const mongoose = require("mongoose");
const { getIO } = require("../socket/socket");
// Populate sender, receiver and replied message
const populateMessageQuery = (query) => {
    return query
        .populate("senderId", "name email")
        .populate("receiverId", "name email")
        .populate({
            path: "replyTo",
            select: "text messageType attachment senderId createdAt",

            populate: {
                path: "senderId",
                select: "name email"
            }
        });
};

// Create same room ID for both users
const getRoomId = (user1, user2) => {
    return [String(user1), String(user2)].sort().join("-");
};
// Send message to all connected devices of both users
const emitMessageToUsers = (io, senderId, receiverId, message) => {
    if (!io) {
        console.log("Socket IO is not initialized");
        return;
    }

    io.to(String(senderId))
        .to(String(receiverId))
        .emit("receive-message", message);

    console.log("LIVE MESSAGE SENT:", message._id);
};



// Validate user IDs
const validateUserIds = (senderId, receiverId) => {
    return (
        senderId &&
        receiverId &&
        mongoose.Types.ObjectId.isValid(senderId) &&
        mongoose.Types.ObjectId.isValid(receiverId)
    );
};

// Validate reply message
const validateReplyTo = async (replyToId, senderId, receiverId) => {
    if (!replyToId) return null;

    if (!mongoose.Types.ObjectId.isValid(replyToId)) {
        throw new Error("Invalid reply message ID");
    }

    const targetMessage = await Message.findById(replyToId);

    if (!targetMessage) {
        throw new Error("Reply message not found");
    }

    const sameConversation =
        (
            String(targetMessage.senderId) === String(senderId) &&
            String(targetMessage.receiverId) === String(receiverId)
        ) ||
        (
            String(targetMessage.senderId) === String(receiverId) &&
            String(targetMessage.receiverId) === String(senderId)
        );

    if (!sameConversation) {
        throw new Error("Reply message does not belong to this chat");
    }

    return targetMessage._id;
};

// Create text message
const createMessage = async (req, res) => {
    try {
        const { senderId, receiverId, text, replyToId } = req.body;

        if (!validateUserIds(senderId, receiverId)) {
            return res.status(400).json({
                success: false,
                message: "Valid sender ID and receiver ID are required"
            });
        }

        if (!text || !text.trim()) {
            return res.status(400).json({
                success: false,
                message: "Message text is required"
            });
        }

        const validReplyId = await validateReplyTo(
            replyToId,
            senderId,
            receiverId
        );

        const message = await Message.create({
            senderId,
            receiverId,
            text: text.trim(),
            messageType: "text",
            replyTo: validReplyId
        });

        const populatedMessage = await populateMessageQuery(
            Message.findById(message._id)
        );

        // const io = req.app.get("io");
        const io = getIO();

        // if (io) {
        //             io.to(String(senderId)).to(String( receiverId))
        // .emit("receive-message", populatedMessage);
        // }
        emitMessageToUsers(io, senderId, receiverId, populatedMessage);
        return res.status(201).json({
            success: true,
            message: "Message sent successfully",
            data: populatedMessage
        });

    } catch (err) {
        console.error("Create message error:", err);

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

// Reply to an existing message
const replyToMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { senderId, receiverId, text } = req.body;

        if (!validateUserIds(senderId, receiverId)) {
            return res.status(400).json({
                success: false,
                message: "Valid sender ID and receiver ID are required"
            });
        }

        if (!text || !text.trim()) {
            return res.status(400).json({
                success: false,
                message: "Reply text is required"
            });
        }

        const validReplyId = await validateReplyTo(
            messageId,
            senderId,
            receiverId
        );

        const replyMessage = await Message.create({
            senderId,
            receiverId,
            text: text.trim(),
            messageType: "text",
            replyTo: validReplyId
        });

        const populatedReply = await populateMessageQuery(
            Message.findById(replyMessage._id)
        );

        const io = getIO();

        emitMessageToUsers(
            io,
            senderId,
            receiverId,
            populatedReply
        );
        // if (io) {
        //     io.to(getRoomId(senderId, receiverId))
        //         .emit("receive-message", populatedReply);
        // }

        return res.status(201).json({
            success: true,
            message: "Reply sent successfully",
            data: populatedReply
        });

    } catch (err) {
        console.error("Reply message error:", err);

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

// Get chat between two users
const chatUser = async (req, res) => {
    try {
        const { user1, user2 } = req.params;

        // Validate both user IDs
        if (
            !mongoose.Types.ObjectId.isValid(user1) ||
            !mongoose.Types.ObjectId.isValid(user2)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        // IMPORTANT: Use user1 and user2 here.
        // Do not use undefined variables userId or receiverId.
        const filter = {
            $and: [
                {
                    $or: [
                        {
                            senderId: user1,
                            receiverId: user2
                        },
                        {
                            senderId: user2,
                            receiverId: user1
                        }
                    ]
                }, {
                    deletedFor: { $ne: user1 }
                },
            ]

        };

        const totalMessages = await Message.countDocuments(filter);

        const messages = await populateMessageQuery(
            Message.find(filter).sort({ createdAt: 1 })
        );

        return res.status(200).json({
            success: true,
            totalMessages,
            messages
        });

    } catch (err) {
        console.error("Fetch chat messages error:", err);

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

// Get chat history
const getChatHistory = async (req, res) => {
    try {
        const { userId, receiverId } = req.params;

        if (
            !mongoose.Types.ObjectId.isValid(userId) ||
            !mongoose.Types.ObjectId.isValid(receiverId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }


        const filter = {
            $and: [
                {
                    $or: [
                        { senderId: userId, receiverId },
                        { senderId: receiverId, receiverId: userId }
                    ]
                },
                {
                    deletedFor: { $ne: userId }
                }
            ]
        };


        const messages = await populateMessageQuery(
            Message.find(filter).sort({ createdAt: 1 })
        );

        return res.status(200).json({
            success: true,
            totalMessages: messages.length,
            messages
        });

    } catch (err) {
        console.error("Chat history error:", err);

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

// Update message
const updateMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const { text } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid message ID"
            });
        }

        if (!text || !text.trim()) {
            return res.status(400).json({
                success: false,
                message: "Message text is required"
            });
        }

        const message = await Message.findByIdAndUpdate(
            id,
            { text: text.trim() },
            { new: true, runValidators: true }
        );

        if (!message) {
            return res.status(404).json({
                success: false,
                message: "Message not found"
            });
        }

        const populatedMessage = await populateMessageQuery(
            Message.findById(message._id)
        );

        return res.status(200).json({
            success: true,
            message: "Message updated successfully",
            data: populatedMessage
        });

    } catch (err) {
        console.error("Update message error:", err);

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

// DELETE MESSAGE: Delete for me / Delete for everyone
const deleteMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const { userId, deletedForEveryone } = req.body;

        // Validate IDs
        if (
            !mongoose.Types.ObjectId.isValid(id) ||
            !mongoose.Types.ObjectId.isValid(userId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid message ID or user ID"
            });
        }

        const currentUserId = String(userId);
        const shouldDeleteForEveryone =
            deletedForEveryone === true ||
            deletedForEveryone === "true";

        const messageDoc = await Message.findById(id);

        if (!messageDoc) {
            return res.status(404).json({
                success: false,
                message: "Message not found"
            });
        }

        const messageSenderId = String(messageDoc.senderId);
        const messageReceiverId = String(messageDoc.receiverId);

        const isSender = messageSenderId === currentUserId;
        const isReceiver = messageReceiverId === currentUserId;


        console.log("Message ID:", id);
        console.log("Current user:", currentUserId);
        console.log("Sender:", messageSenderId);
        console.log("Receiver:", messageReceiverId);
        console.log("Is sender:", isSender);
        console.log("Is receiver:", isReceiver);
        console.log("Delete for everyone:", shouldDeleteForEveryone);


        // Only participants in this conversation can delete this message.
        if (!isSender && !isReceiver) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to delete this message"
            });
        }

        // DELETE FOR EVERYONE
        // Only the original sender can delete for everyone.
        if (shouldDeleteForEveryone) {
            if (!isSender) {
                return res.status(403).json({
                    success: false,
                    message: "Only the original sender can delete this message for everyone"
                });
            }

            if (messageDoc.deletedForEveryone) {
                return res.status(200).json({
                    success: true,
                    alreadyDeleted: true,
                    message: "Message is already deleted for everyone",
                    messageId: String(messageDoc._id),
                    deletedAt: messageDoc.deletedAt
                });
            }

            messageDoc.deletedForEveryone = true;
            messageDoc.deletedAt = new Date();
            messageDoc.text = "";

            messageDoc.attachment = {
                url: "",
                name: "",
                type: "",
                size: 0
            };

            await messageDoc.save();

            const deletedMessage = {
                messageId: String(messageDoc._id),
                senderId: messageSenderId,
                receiverId: messageReceiverId,
                deletedForEveryone: true,
                isDeleted: true,
                deletedAt: messageDoc.deletedAt
            };

            // Notify both participants' connected devices.
            const io = getIO();

            if (io) {
                io.to(messageSenderId)
                    .to(messageReceiverId)
                    .emit("message-deleted", deletedMessage);
            }

            return res.status(200).json({
                success: true,
                message: "Message deleted for everyone",
                messageId: String(messageDoc._id),
                deletedForEveryone: true,
                deletedAt: messageDoc.deletedAt,
                data: deletedMessage
            });
        }

        // DELETE FOR ME
        // Both sender and receiver can delete the message from their own chat.
        const alreadyDeletedForMe = (messageDoc.deletedFor || []).some(
            (deletedUserId) =>
                String(deletedUserId) === currentUserId
        );

        if (!alreadyDeletedForMe) {
            messageDoc.deletedFor.push(
                new mongoose.Types.ObjectId(currentUserId)
            );

            await messageDoc.save();
        }

        return res.status(200).json({
            success: true,
            message: "Message deleted for you",
            messageId: String(messageDoc._id),
            deletedForEveryone: false
        });

    } catch (error) {
        console.error("Delete message error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Message deletion failed"
        });
    }
};

// Message statistics
const statsMessage = async (req, res) => {
    try {
        const stats = await Message.aggregate([
            {
                $group: {
                    _id: "$senderId",
                    totalMessages: { $sum: 1 }
                }
            },
            {
                $sort: {
                    totalMessages: -1
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            stats
        });

    } catch (err) {
        console.error("Message statistics error:", err);

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

// Upload image
const upload = async (req, res) => {
    try {
        const { senderId, receiverId } = req.body;

        if (!validateUserIds(senderId, receiverId)) {
            return res.status(400).json({
                success: false,
                message: "Valid sender and receiver IDs are required"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select an image"
            });
        }

        const message = await Message.create({
            senderId,
            receiverId,
            text: "",
            messageType: "image",
            attachment: {
                url: `/uploads/images/${req.file.filename}`,
                name: req.file.originalname,
                type: req.file.mimetype,
                size: req.file.size
            }
        });

        const savedMessage = await populateMessageQuery(
            Message.findById(message._id)
        );

        const io = getIO()
        emitMessageToUsers(io, senderId, receiverId, savedMessage);
        return res.status(201).json({
            success: true,
            message: "Image uploaded successfully",
            data: savedMessage
        });

    } catch (err) {
        console.error("Image upload error:", err);

        return res.status(500).json({
            success: false,
            message: err.message || "Image upload failed"
        });
    }
};

// Upload single file
const uploadFile = async (req, res) => {
    try {
        const { senderId, receiverId } = req.body;

        if (!validateUserIds(senderId, receiverId)) {
            return res.status(400).json({
                success: false,
                message: "Valid sender and receiver IDs are required"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a file"
            });
        }

        const message = await Message.create({
            senderId,
            receiverId,
            text: "",
            messageType: "file",
            attachment: {
                url: `/uploads/files/${req.file.filename}`,
                name: req.file.originalname,
                type: req.file.mimetype,
                size: req.file.size
            }
        });

        const savedMessage = await populateMessageQuery(
            Message.findById(message._id)
        );

        const io = getIO()
        emitMessageToUsers(io, senderId, receiverId, savedMessage);
        return res.status(201).json({
            success: true,
            message: "File uploaded successfully",
            data: savedMessage
        });

    } catch (err) {
        console.error("File upload error:", err);

        return res.status(500).json({
            success: false,
            message: err.message || "File upload failed"
        });
    }
};

const uploadAudio = async (req, res) => {
    try {
        const { senderId, receiverId } = req.body;

        if (
            !senderId ||
            !receiverId ||
            !mongoose.Types.ObjectId.isValid(senderId) ||
            !mongoose.Types.ObjectId.isValid(receiverId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid senderId and receiverId are required",
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Audio file is required",
            });
        }

        const message = await Message.create({
            senderId,
            receiverId,
            text: "",
            messageType: "audio",
            attachment: {
                url: `/uploads/audio/${req.file.filename}`,
                type: req.file.mimetype,
                name: req.file.originalname,
                size: req.file.size,
            },
        });

        const savedMessage = await Message.findById(message._id)
            .populate("senderId", "name email")
            .populate("receiverId", "name email");

        const io = getIO();

        if (io) {
            emitMessageToUsers(io, senderId, receiverId, savedMessage);
        }

        return res.status(201).json({
            success: true,
            message: "Audio uploaded successfully",
            data: savedMessage,
        });
    } catch (err) {
        console.error("Audio upload error:", err);

        return res.status(500).json({
            success: false,
            message: err.message || "Audio upload failed",
        });
    }
};
// Upload multiple files
const uploadMultipleFiles = async (req, res) => {
    try {
        const { senderId, receiverId } = req.body;

        if (!validateUserIds(senderId, receiverId)) {
            return res.status(400).json({
                success: false,
                message: "Valid sender and receiver IDs are required"
            });
        }

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please select at least one file"
            });
        }

        if (req.files.length > 5) {
            return res.status(400).json({
                success: false,
                message: "Maximum 5 files are allowed"
            });
        }

        const createdMessages = await Promise.all(
            req.files.map((file) => {
                return Message.create({
                    senderId,
                    receiverId,
                    text: "",
                    messageType: "file",
                    attachment: {
                        url: `/uploads/files/${file.filename}`,
                        name: file.originalname,
                        type: file.mimetype,
                        size: file.size
                    }
                });
            })
        );

        const savedMessages = await Message.populate(createdMessages, [
            { path: "senderId", select: "name email" },
            { path: "receiverId", select: "name email" }
        ]);
        const io = getIO()
        savedMessages.forEach((message) => {
            emitMessageToUsers(io, senderId, receiverId, message);
        })
        return res.status(201).json({
            success: true,
            message: "Files uploaded successfully",
            totalFiles: savedMessages.length,
            data: savedMessages
        });

    } catch (err) {
        console.error("Multiple file upload error:", err);

        return res.status(500).json({
            success: false,
            message: err.message || "Multiple file upload failed"
        });
    }
};

module.exports = {
    createMessage,
    replyToMessage,
    chatUser,
    updateMessage,
    upload,
    uploadFile,
    uploadAudio,
    uploadMultipleFiles,
    deleteMessage,
    getChatHistory,
    statsMessage
};
