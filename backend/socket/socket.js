

const { Server } = require("socket.io");
const mongoose = require("mongoose");

const Message = require("../module/message");
const User = require("../module/user");
const Group = require("../module/group");
const GroupMessage = require("../module/groupMessage");

const groupSocketHandler = require("./groupSocket");

let io;

const onlineUsers = new Map();
const socketUsers = new Map();
const activeCalls = new Map();

function getOnlineUsers() {
    return Array.from(onlineUsers.keys());
}

function broadcastOnlineUsers() {
    if (io) {
        io.emit("online-users", getOnlineUsers());
    }
}

function isValidId(id) {
    return mongoose.Types.ObjectId.isValid(String(id || ""));
}

function getRoomId(userId, receiverId) {
    return [String(userId), String(receiverId)]
        .sort()
        .join("-");
}



// Send status update to all sender devices / tabs
function notifySender(message, status) {
    // const senderId = String(message.senderId);
    const senderSockets = onlineUsers.get(String(message.senderId));

    if (!senderSockets) return;

    for (const socketId of senderSockets) {
        io.to(socketId).emit("message-status", {
            messageId: String(message._id),
            status,
            readAt: message.readAt || null
        });
    }
}

// Mark one message as delivered
async function markDelivered(messageId, receiverId) {
    if (!isValidId(messageId) || !isValidId(receiverId)) return;

    const message = await Message.findOneAndUpdate({
        _id: messageId, receiverId: receiverId, status: "sent"
    }, {
        $set: {
            status: "delivered"
        }
    }, { new: true });
    if (!message) return;
    // if (String(message.receiverId) !== String(receiverId)) return;
    // if (["read","delivered"].includes(message.status)) {
    //     return;
    // }

    // message.status = "delivered";
    // await message.save();

    notifySender(message, "delivered");
}

// Mark one message as read
async function markRead(messageId, receiverId) {
    if (!isValidId(messageId)) return;
    const message = await Message.findById(messageId);
    if (!message) return;
    if (String(message.receiverId) !== String(receiverId)) return;
    if (message.status === "read") return;
    message.status = "read";
    message.readAt = new Date();
    await message.save();
    notifySender(message, "read");
}

// Mark all incoming unread messages in the opened chat as read
async function markChatRead(senderId, receiverId) {
    if (!isValidId(senderId) || !isValidId(receiverId)) return;
    const unreadMessages = await Message.find({
        senderId,
        receiverId,
        status: { $ne: "read" }
    });
    if (!unreadMessages.length) return;

    const readAt = new Date();

    await Message.updateMany(
        {
            senderId,
            receiverId,
            status: { $ne: "read" }
        },
        {
            $set: {
                status: "read",
                readAt
            }
        }
    );

    // Notify sender about every message that became read
    for (const message of unreadMessages) {
        message.status = "read";
        message.readAt = readAt;

        notifySender(message, "read");
    }
}
async function updateCallHistory(call, updates) {
    if (!call?.messageId) return null;
    const updatedMessage = await Message.findByIdAndUpdate(call.messageId, { $set: updates }, { new: true })
        .populate("senderId", "name email").populate("receiverId", "name email")
    if (updatedMessage) {
        const roomId = getRoomId(call.from, call.to);
        io.to(roomId).emit("call-history-updated", updatedMessage)
        io.to(call.from).emit("call-history-updated", updatedMessage)
        io.to(call.to).emit("call-history-updated", updatedMessage)
    }
    return updatedMessage;
}
function clearCallTimer(call) {
    if (call?.timer) {
        clearTimeout(call.timer);
        call.timer = null;
    }
}

async function finishMissedCall(callId) {
    const call = activeCalls.get(callId);
    if (!call || call.acceptedAt) return;
    clearCallTimer(call);
    try {
        await updateCallHistory(call, { callStatus: "missed", callEndedAt: new Date(), callDuration: 0 });
        io.to(call.from).emit("call-missed", {
            from: call.to, callId
        })
        io.to(call.to).emit("call-ended", {
            from: call.from, callId, reason: "missed"
        })
        activeCalls.delete(callId)
    } catch (err) {
        console.error("Misssed call error", err);

    }
}
function initializeSocket(server) {
    const allowedOrigins = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://192.168.1.8:3000",
        "http://192.168.1.10:3000",
        process.env.FRONTEND_URL,
    ].filter(Boolean);


    io = new Server(server, {
        path: "/socket.io",
        cors: {
            origin: allowedOrigins,
            methods: ["GET", "POST"],
            credentials: true,
        },
        transports: ["websocket", "polling"],
        pingInterval: 25000,
        pingTimeout: 60000,
    });
    io.on("connection", (socket) => {
        console.log("SOCKET CONNECTED:", socket.id);

        // Register group chat and group voice-call events once.
        groupSocketHandler({
            io,
            socket,
            group: Group,
            groupMessage: GroupMessage,
        });



        socket.on("join", async (userId, ack) => {
            let ackSent = false;

            try {
                const id =
                    typeof userId === "object"
                        ? String(
                            userId?._id ||
                            userId?.userId ||
                            userId?.id ||
                            ""
                        )
                        : String(userId || "");

                if (!mongoose.Types.ObjectId.isValid(id)) {
                    ackSent = true;
                    return ack?.({
                        success: false,
                        message: "Invalid user ID",
                    });
                }

                const previousId = socketUsers.get(socket.id);

                if (previousId && previousId !== id) {
                    const previousSockets = onlineUsers.get(previousId);
                    previousSockets?.delete(socket.id);

                    if (previousSockets?.size === 0) {
                        onlineUsers.delete(previousId);
                    }
                }

                socket.userId = id;
                socket.data.userId = id;

                let userSockets = onlineUsers.get(id);

                if (!userSockets) {
                    userSockets = new Set();
                    onlineUsers.set(id, userSockets);
                }

                userSockets.add(socket.id);
                socketUsers.set(socket.id, id);

                await socket.join(id);

                // Send acknowledgement immediately
                ackSent = true;
                ack?.({
                    success: true,
                    userId: id,
                    socketId: socket.id,
                });

                // Update database after acknowledgement
                await User.findByIdAndUpdate(id, {
                    $set: { isOnline: true },
                });

                io.emit("user-status", {
                    userId: id,
                    isOnline: true,
                    lastSeen: null,
                });

                broadcastOnlineUsers();

                console.log("USER JOINED SOCKET:", {
                    userId: id,
                    socketId: socket.id,
                });

            } catch (error) {
                console.error("Socket join error:", error);

                if (!ackSent) {
                    ack?.({
                        success: false,
                        message: error.message || "Socket join failed",
                    });
                }
            }
        });


        // Keep your existing private chat, message, typing,
        // delivery, read receipt, and one-to-one call handlers here.

        socket.on("disconnect", async () => {
            try {
                const userId = socketUsers.get(socket.id);
                if (!userId) return;

                socketUsers.delete(socket.id);

                const userSockets = onlineUsers.get(userId);
                userSockets?.delete(socket.id);

                if (userSockets?.size) return;

                onlineUsers.delete(userId);

                const lastSeen = new Date();

                await User.findByIdAndUpdate(userId, {
                    $set: {
                        isOnline: false,
                        lastSeen,
                    },
                });

                io.emit("user-status", {
                    userId,
                    isOnline: false,
                    lastSeen,
                });

                broadcastOnlineUsers();
            } catch (error) {
                console.error("Disconnect error:", error);
            }
        });

        socket.on("react-to-message", async (data = {}, ack) => {
            try {
                const userId = String(socket.userId || "");
                const messageId = String(data.messageId || "");
                const emoji = String(data.emoji || "").trim();

                console.log("REACTION RECEIVED:", {
                    userId,
                    messageId,
                    emoji,
                });

                if (
                    !isValidId(userId) ||
                    !isValidId(messageId) ||
                    !emoji ||
                    emoji.length > 20
                ) {
                    throw new Error("Invalid reaction data.");
                }

                const message = await Message.findById(messageId);

                if (!message) {
                    throw new Error("Message not found.");
                }

                const isParticipant =
                    String(message.senderId) === userId ||
                    String(message.receiverId) === userId;

                if (!isParticipant) {
                    throw new Error("You cannot react to this message.");
                }

                if (message.deletedForEveryone) {
                    throw new Error("Cannot react to deleted message.");
                }

                if (!Array.isArray(message.reactions)) {
                    message.reactions = [];
                }

                const existingIndex = message.reactions.findIndex(
                    (reaction) => String(reaction.userId) === userId
                );

                if (existingIndex !== -1) {
                    const existing = message.reactions[existingIndex];

                    if (existing.emoji === emoji) {
                        message.reactions.splice(existingIndex, 1);
                    } else {
                        existing.emoji = emoji;
                        existing.createdAt = new Date();
                    }
                } else {
                    message.reactions.push({
                        userId,
                        emoji,
                        createdAt: new Date(),
                    });
                }

                await message.save();

                const updatedMessage = await Message.findById(messageId)
                    .select("_id senderId receiverId reactions")
                    .lean();

                const reactionData = {
                    messageId: String(updatedMessage._id),
                    reactions: updatedMessage.reactions.map((reaction) => ({
                        userId: String(reaction.userId),
                        emoji: reaction.emoji,
                        createdAt: reaction.createdAt,
                    })),
                };

                const roomId = getRoomId(
                    updatedMessage.senderId,
                    updatedMessage.receiverId
                );

                console.log("REACTION SAVED:", reactionData);
                console.log("REACTION ROOM:", roomId);

                io.to(roomId).emit(
                    "message-reaction-updated",
                    reactionData
                );

                ack?.({
                    success: true,
                    ...reactionData,
                });

            } catch (error) {
                console.error("REACTION ERROR:", error);

                socket.emit("reaction-error", {
                    message: error.message,
                });

                ack?.({
                    success: false,
                    message: error.message,
                });
            }
        });
        // JOIN PRIVATE CHAT
        socket.on("join-chat", async ({ userId, receiverId } = {}) => {
            try {
                if (
                    !socket.userId ||
                    String(userId) !== socket.userId ||
                    !isValidId(receiverId)
                ) return;

                const roomId = getRoomId(userId, receiverId);
                socket.join(roomId);
                console.log("Joined chat:", roomId);
                // When the receiver opens this chat, mark messages
                // received from the other user as read.
                await markChatRead(
                    String(receiverId),
                    String(userId)
                );

            } catch (error) {
                console.error("Join chat error:", error);
            }
        });


        // SEND MESSAGE THROUGH SOCKET


        socket.on("send-message", async (data = {}) => {
            try {
                const { senderId, receiverId, text } = data;

                if (
                    String(senderId) !== socket.userId ||
                    !isValidId(receiverId) ||
                    !text?.trim()
                ) {
                    return socket.emit("message-error", {
                        message: "Invalid message data"
                    });
                }

                const message = await Message.create({
                    senderId,
                    receiverId,
                    text: text.trim(),
                    status: "sent"
                });

                const savedMessage = await Message.findById(message._id)
                    .populate("senderId", "name email")
                    .populate("receiverId", "name email");

                // const roomId = getRoomId(senderId, receiverId);
                // send message to all devics of sender and receiver
                io.to(String(senderId)).to(String(receiverId)).emit("receive-message", savedMessage);

                socket.emit("message-status", {
                    messageId: String(message._id),
                    status: "sent"
                });

                const receiverSockets = onlineUsers.get(String(receiverId));

                if (receiverSockets) {
                    for (const socketId of receiverSockets) {
                        io.to(socketId).emit("new-message-notification", {
                            messageId: String(message._id),
                            senderId: String(senderId)
                        });
                    }
                }

            } catch (error) {
                console.error("Send message error:", error);

                socket.emit("message-error", {
                    message: "Message could not be sent"
                });
            }
        });
        // MESSAGE DELIVERED
        socket.on("message-delivered", async ({ messageId } = {}) => {
            try {
                if (!socket.userId) return;

                await markDelivered(messageId, socket.userId);

            } catch (error) {
                console.error("Delivered error:", error);
            }
        });
        // MESSAGE READ / BLUE TICKS
        socket.on("message-read", async ({ messageId } = {}) => {
            try {
                if (!socket.userId) return;

                await markRead(messageId, socket.userId);

            } catch (error) {
                console.error("Read error:", error);
            }
        });

        // Optional event: mark all messages in a conversation as read
        socket.on("mark-chat-read", async ({ senderId } = {}) => {
            try {
                if (
                    !socket.userId ||
                    !isValidId(senderId)
                ) return;

                await markChatRead(senderId, socket.userId);

            } catch (error) {
                console.error("Mark chat read error:", error);
            }
        });


        // TYPING


        socket.on("typing", ({ userId, receiverId } = {}) => {
            if (
                String(userId) !== socket.userId ||
                !isValidId(receiverId)
            ) return;

            const roomId = getRoomId(userId, receiverId);

            socket.to(roomId).emit("typing", {
                userId: String(userId)
            });
        });

        socket.on("stop-typing", ({ userId, receiverId } = {}) => {
            if (
                String(userId) !== socket.userId ||
                !isValidId(receiverId)
            ) return;

            const roomId = getRoomId(userId, receiverId);

            socket.to(roomId).emit("stop-typing", {
                userId: String(userId)
            });
        });


        // VOICE CALL + VIDEO CALL SIGNALING

        // const updateCallHistory = async (call, updates) => {
        //     const updatedMessage = await Message.findByIdAndUpdate(call.messageId, { $set: updates }, { new: true })
        //         .populate("senderId", "name email").populate("receiverId", "name email")
        //     if (updatedMessage) {
        //         const roomId = getRoomId(call.from, call.to)
        //         io.to(roomId).emit("call-history-updated", updatedMessage)
        //     }
        //     return updatedMessage;
        // }


        socket.on("call-user", async (data = {}) => {
            try {
                const { to, callId, callType, callerName } = data;
                const from = String(socket.data.userId || socket.userId || "")

                if (
                    !from ||
                    !isValidId(from) ||
                    !isValidId(to) ||
                    !callId ||
                    !["audio", "video"].includes(callType) ||
                    from === String(to)
                ) {
                    socket.emit("call-error", {
                        message: "Invalid call information"
                    });
                    return;
                }

                if (activeCalls.has(callId)) {
                    socket.emit("call-error", {
                        message: "This call is already active"
                    });
                    return;
                }
                console.log("private call check", {
                    callerId: from, receiverId: String(to),
                    onlineUserIds: getOnlineUsers(),
                    receiverSockets: onlineUsers.get(String(to)) ? [...onlineUsers.get(String(to))] : [],
                });

                // Check receiver online
                const receiverSockets = onlineUsers.get(String(to));

                if (!receiverSockets || receiverSockets.size === 0) {
                    socket.emit("call-missed", {
                        from: String(to),
                        callId,
                        message: "User is offline"
                    });
                    return;
                }

                // Save call history
                const callMessage = await Message.create({
                    senderId: from,
                    receiverId: to,
                    text: callType === "video" ? "Video call" : "Voice Call",
                    messageType: "call",
                    callId,
                    callType,
                    callStatus: "ringing",
                    callDuration: 0,
                    callStartedAt: new Date(),
                    callAnsweredAt: null,
                    callEndedAt: null,
                    status: "sent"
                });

                const call = {
                    callId,
                    messageId: callMessage._id,
                    from: String(from),
                    to: String(to),
                    callType,
                    status: "ringing",
                    startedAt: new Date(),
                    acceptedAt: null,
                    timer: null,
                    // multiparty (suport
                    participants: new Set([String(from), String(to)]),
                    invitedParticipants: new Set(),
                    rejectedParticipants: new Set(),
                };

                activeCalls.set(callId, call);

                const savedMessage = await Message.findById(callMessage._id)
                    .populate("senderId", "name email")
                    .populate("receiverId", "name email");

                // Send incoming call to receiver's personal room
                io.to(String(to)).emit("incoming-call", {
                    from: String(from),
                    to: String(to),
                    callId,
                    callType,
                    callerName: callerName || "Unknown User",
                    messageId: String(callMessage._id)
                });

                // Send call history to chat room
                const roomId = getRoomId(from, to);
                io.to(roomId).emit("receive-message", savedMessage);

                call.timer = setTimeout(() => {
                    finishMissedCall(callId);
                }, 45000);

                console.log("Outgoing call:", {
                    from,
                    to,
                    callId,
                    callType,
                    receiverSocketCount: receiverSockets.size
                });

            } catch (err) {
                console.error("Call start error:", err);

                socket.emit("call-error", {
                    message: "Unable to start call"
                });
            }
        });


        socket.on("accept-call", async ({ to, callId } = {}) => {
            try {
                const userId = String(socket.userId || "");
                const call = activeCalls.get(String(callId));

                if (
                    !call ||
                    String(call.to) !== userId ||
                    String(call.from) !== String(to) ||
                    call.status !== "ringing"
                ) {
                    console.log("Invalid accept-call:", userId, callId);
                    return;
                }

                clearCallTimer(call);

                call.status = "accepted";
                call.acceptedAt = new Date();

                await updateCallHistory(call, {
                    callStatus: "accepted",
                    callAnsweredAt: call.acceptedAt,
                });

                io.to(call.from).emit("call-accepted", {
                    from: call.to,
                    callId,
                });

                console.log("CALL ACCEPTED:", callId);

            } catch (error) {
                console.error("Accept call error:", error);
            }
        });
        socket.on("reject-call", async ({ to, callId } = {}) => {
            try {
                const userId = String(socket.userId || "");
                const call = activeCalls.get(String(callId));
                if (
                    !call ||
                    String(call.to) !== userId ||
                    String(call.from) !== String(to) ||
                    call.status !== "ringing"
                ) {
                    console.log("Invalid reject-call:", userId, callId);
                    return;
                }
                clearCallTimer(call);
                call.status = "rejected";
                await updateCallHistory(call, {
                    callStatus: "rejected",
                    callEndedAt: new Date(),
                    callDuration: 0,
                });
                io.to(call.from).emit("call-rejected", {
                    from: call.to,
                    callId,
                });
                io.to(call.to).emit("call-rejected-confirmed", {
                    from: call.from,
                    callId,
                });
                activeCalls.delete(String(callId));
                console.log("CALL REJECTED:", callId);
            } catch (error) {
                console.error("Reject call error:", error);
            }
        });

        // ADD PARTICIPANTS TO PRIVATE VIDEO/VOICE CALL


        socket.on("invite-call-participants", async (data = {}, ack) => {
            const respond = (result) => {
                if (typeof ack === "function") {
                    ack(result);
                }
            };

            console.log("INVITE PARTICIPANTS EVENT RECEIVED");
            console.log("Socket ID:", socket.id);
            console.log("Socket User ID:", socket.userId);
            console.log("Request:", data);

            try {
                const userId = String(
                    socket.userId || socket.data?.userId || ""
                );

                const callId = String(data.callId || "");

                const participantIds = Array.isArray(data.participantIds)
                    ? [...new Set(data.participantIds.map((id) => String(id).trim()))]
                    : [];

                // 1. Validate the logged-in user.
                if (!mongoose.Types.ObjectId.isValid(userId)) {
                    console.log("INVITE FAILED: Socket user is not joined.");

                    return respond({
                        success: false,
                        message: "Socket user is not authenticated. Please reconnect.",
                    });
                }

                // 2. Validate the call.
                const call = activeCalls.get(callId);

                if (!call) {
                    console.log("INVITE FAILED: Call not found:", callId);

                    return respond({
                        success: false,
                        message: "Active call not found. Please restart the call.",
                    });
                }

                if (!call.acceptedAt || call.status !== "accepted") {
                    return respond({
                        success: false,
                        message: "Please connect the call before inviting users.",
                    });
                }

                if (!call.participants?.has(userId)) {
                    return respond({
                        success: false,
                        message: "You are not a participant in this call.",
                    });
                }

                if (!participantIds.length) {
                    return respond({
                        success: false,
                        message: "Please select at least one user.",
                    });
                }

                // 3. Get the inviter's details.
                const inviter = await User.findById(userId)
                    .select("name username")
                    .lean();

                if (!inviter) {
                    return respond({
                        success: false,
                        message: "Your user account was not found.",
                    });
                }

                const invited = [];
                const unavailable = [];

                // 4. Validate each selected participant.
                for (const participantId of participantIds) {
                    if (
                        !mongoose.Types.ObjectId.isValid(participantId) ||
                        participantId === userId ||
                        call.participants.has(participantId) ||
                        call.invitedParticipants?.has(participantId)
                    ) {
                        unavailable.push(participantId);
                        continue;
                    }

                    const userExists = await User.exists({
                        _id: participantId,
                    });

                    if (!userExists) {
                        unavailable.push(participantId);
                        continue;
                    }

                    // Your onlineUsers map stores Set(socket IDs).
                    const userSockets = onlineUsers.get(participantId);

                    if (!userSockets || userSockets.size === 0) {
                        unavailable.push(participantId);
                        continue;
                    }

                    // 5. Register invitation.
                    call.invitedParticipants.add(participantId);

                    // 6. Notify the invited user's personal room.
                    io.to(participantId).emit("incoming-call-invite", {
                        callId,
                        from: userId,
                        callerName:
                            inviter.name || inviter.username || "User",
                        callType: call.callType,
                    });

                    invited.push(participantId);

                    console.log("INVITATION SENT:", {
                        callId,
                        from: userId,
                        to: participantId,
                    });
                }

                const result = {
                    success: true,
                    invited,
                    unavailable,
                    message: invited.length
                        ? "Invitation sent successfully."
                        : "No eligible online users found.",
                };

                console.log("INVITATION RESULT:", result);

                // 7. Send acknowledgement to the frontend.
                return respond(result);

            } catch (error) {
                console.error("INVITE PARTICIPANTS ERROR:", error);

                return respond({
                    success: false,
                    message: error.message || "Unable to invite participants.",
                });
            }
        });


        socket.on("accept-group-call-invite", async (data = {}, ack) => {
            try {
                const userId = String(socket.userId || "");
                const callId = String(data.callId || "");

                const call = activeCalls.get(callId);

                if (
                    !call ||
                    !call.invitedParticipants?.has(userId) ||
                    call.participants.has(userId)
                ) {
                    return ack?.({
                        success: false,
                        message: "Invitation is no longer valid.",
                    });
                }

                const user = await User.findById(userId)
                    .select("name username")
                    .lean();

                if (!user) {
                    return ack?.({
                        success: false,
                        message: "User not found.",
                    });
                }

                call.invitedParticipants.delete(userId);
                call.participants.add(userId);

                const participant = {
                    userId,
                    name: user.name || user.username || "Participant",
                };

                for (const existingUserId of call.participants) {
                    if (existingUserId === userId) continue;

                    io.to(existingUserId).emit(
                        "private-call-participant-joined",
                        {
                            callId,
                            participant,
                        }
                    );
                }

                ack?.({
                    success: true,
                    callId,
                    participants: [...call.participants],
                });

            } catch (error) {
                console.error("Accept invitation error:", error);

                ack?.({
                    success: false,
                    message: error.message,
                });
            }
        });


        socket.on("reject-group-call-invite", (data = {}, ack) => {
            const userId = String(socket.userId || "");
            const callId = String(data.callId || "");

            const call = activeCalls.get(callId);

            if (!call || !call.invitedParticipants?.has(userId)) {
                return ack?.({
                    success: false,
                    message: "Invitation not found.",
                });
            }

            call.invitedParticipants.delete(userId);
            call.rejectedParticipants.add(userId);

            for (const existingUserId of call.participants) {
                io.to(existingUserId).emit(
                    "group-call-participant-rejected",
                    {
                        callId,
                        userId,
                    }
                );
            }

            ack?.({ success: true });
        });

        socket.on("group-call-webrtc-offer", (data = {}) => {
            const from = String(socket.userId || "");
            const to = String(data.to || "");
            const callId = String(data.callId || "");
            const call = activeCalls.get(callId);
            if (!call || !call.participants.has(from) || !call.participants.has(to) || !data.offer) return;
            io.to(to).emit("group-call-webrtc-offer", {
                from, to, callId, offer: data.offer
            })
        })
        // multipatry 
        socket.on("group-call-webrtc-answer", (data = {}) => {
            const from = String(socket.userId || "");
            const to = String(data.to || "");
            const callId = String(data.callId || "")
            const call = activeCalls.get(callId);
            if (!call || !call.participants.has(from) || !call.participants.has(to) || !data.answer) return;
            io.to(to).emit("group-call-webrtc-answer", {
                from, to, callId, answer: data.answer
            })
        })

        socket.on("group-call-webrtc-ice", (data = {}) => {
            const from = String(socket.userId || "");
            const to = String(data.to || "");
            const callId = String(data.callId || "");
            const call = activeCalls.get(callId);
            if (!call || !call.participants.has(from) || !call.participants.has(to) || !data.candidate) return;
            io.to(to).emit("group-call-webrtc-ice", {
                from, to, callId, candidate: data.candidate
            })
        })
        socket.on("webrtc-offer", (data = {}) => {

            const { to, offer, callId } = data;
            const call = activeCalls.get(callId)

            if (!socket.userId || !call || !offer || String(call.from) !== String(socket.userId) || String(call.to) !== String(to)) return;

            io.to(String(to)).emit("webrtc-offer", {
                from: String(socket.userId),
                offer,
                callId
            });

        });

        socket.on("webrtc-answer", (data = {}) => {
            const { to, answer, callId } = data;
            const call = activeCalls.get(callId);
            if (!socket.userId || !call || !answer || String(call.to) !== String(socket.userId) || String(call.from) !== String(to)) return;

            io.to(String(to)).emit("webrtc-answer", {
                from: socket.userId,
                answer,
                callId
            });
        });

        socket.on("webrtc-ice-candidate", (data = {}) => {
            const { to, candidate, callId } = data;
            const call = activeCalls.get(callId)
            if (!socket.userId || !call || !candidate || !isValidId(to) || !call.acceptedAt) return;
            const isCaller = String(call.from) === String(socket.userId);
            const isReceiver = String(call.to) === String(socket.userId);
            if (!isCaller && !isReceiver) return;
            const expectdPeer = isCaller ? call.to : call.from;
            if (String(to) !== String(expectdPeer)) return;
            io.to(String(to)).emit("webrtc-ice-candidate", {
                from: socket.userId,
                candidate,
                callId
            });
        });

        socket.on("end-call", async ({ callId } = {}) => {
            try {
                const userId = String(socket.userId || "");
                const call = activeCalls.get(String(callId));

                if (!call || !call.participants?.has(userId)) return;

                clearCallTimer(call);

                const endedAt = new Date();

                const duration = call.acceptedAt
                    ? Math.max(
                        0,
                        Math.floor(
                            (endedAt.getTime() - call.acceptedAt.getTime()) / 1000
                        )
                    )
                    : 0;

                await updateCallHistory(call, {
                    callStatus: call.acceptedAt ? "completed" : "cancelled",
                    callDuration: duration,
                    callEndedAt: endedAt,
                });

                for (const participantId of call.participants) {
                    if (participantId !== userId) {
                        io.to(participantId).emit("call-ended", {
                            from: userId,
                            callId,
                        });
                    }
                }

                activeCalls.delete(String(callId));

            } catch (error) {
                console.error("End call error:", error);
            }
        });

        // DISCONNECT / OFFLINE
        socket.on("disconnect", async () => {
            try {
                const userId = socketUsers.get(socket.id);

                if (!userId) return;

                socketUsers.delete(socket.id);

                const userSockets = onlineUsers.get(userId);

                if (userSockets) {
                    userSockets.delete(socket.id);
                }

                // Another tab/device is still connected
                if (userSockets && userSockets.size > 0) {
                    return;
                }

                onlineUsers.delete(userId);

                const lastSeen = new Date();

                await User.findByIdAndUpdate(userId, {
                    $set: {
                        isOnline: false,
                        lastSeen
                    }
                });

                io.emit("user-status", {
                    userId,
                    isOnline: false,
                    lastSeen
                });

                broadcastOnlineUsers();

                console.log("User offline:", userId);

            } catch (error) {
                console.error("Disconnect error:", error);
            }
        });
    });

    return io;
}


function getIO() {
    if (!io) {
        throw new Error("Socket.IO not initialized");
    }

    return io;
}

module.exports = {
    initializeSocket,
    getIO,
    getOnlineUsers,
};
