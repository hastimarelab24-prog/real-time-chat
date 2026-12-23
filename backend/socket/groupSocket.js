
const crypto = require("crypto");

const activeGroupCalls = new Map();




const mongoose = require("mongoose");

const normalizeId = (value) => {
  if (value === null || value === undefined) {
    return "";
  }

  // MongoDB ObjectId
  if (value instanceof mongoose.Types.ObjectId) {
    return value.toHexString();
  }

  // String
  if (typeof value === "string") {
    return value.trim();
  }

  // Number
  if (typeof value === "number") {
    return String(value);
  }

  // Mongoose document
  if (typeof value.toObject === "function") {
    return normalizeId(value.toObject());
  }

  // Plain object only
  if (typeof value === "object") {
    const plainId = Object.getOwnPropertyDescriptor(
      value,
      "_id"
    );

    if (plainId && "value" in plainId) {
      return normalizeId(plainId.value);
    }

    const id = Object.getOwnPropertyDescriptor(value, "id");

    if (id && "value" in id) {
      return normalizeId(id.value);
    }

    const userId = Object.getOwnPropertyDescriptor(
      value,
      "userId"
    );

    if (userId && "value" in userId) {
      return normalizeId(userId.value);
    }
  }

  return "";
};




const validId = (id) => /^[a-f\d]{24}$/i.test(normalizeId(id));

module.exports = ({ io, socket, group: Group, groupMessage: GroupMessage }) => {

  const getUserId = () =>
    String(socket.userId || socket.data?.userId || "");

  const getCallRoom = (groupId) => `group-call:${groupId}`;

  const respond = (ack, data) => {
    if (typeof ack === "function") ack(data);
  };


  const getGroup = async (groupId, userId) => {
    const group = await Group.findById(groupId)
      .select("_id name members createdBy")
      .lean();

    if (!group) {
      throw new Error("Group not found.");
    }

    const members = Array.isArray(group.members)
      ? group.members
      : [];

    const isMember = members.some(
      (member) => normalizeId(member) === userId
    );

    if (!isMember) {
      throw new Error("You are not a member of this group.");
    }

    return group;
  };


  const getCall = (groupId, callId) => {
    const call = activeGroupCalls.get(groupId);

    if (!call || call.callId !== String(callId)) {
      return null;
    }

    return call;
  };




  const saveGroupCallHistory = async (call, updates = {}) => {
    if (!call?.messageId) {
      console.error("Call history messageId missing");
      return null;
    }

    const updated = await GroupMessage.findByIdAndUpdate(
      call.messageId,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate("senderId", "name fullName username email profilePic")
      .lean();

    if (updated) {
      // Correct group room name
      io.to(`group:${call.groupId}`).emit(
        "receive-group-message",
        updated
      );

      io.to(`group:${call.groupId}`).emit(
        "group-call-history-updated",
        updated
      );

      console.log("GROUP CALL HISTORY UPDATED:", {
        id: updated._id,
        callType: updated.callType,
        callStatus: updated.callStatus,
      });
    }

    return updated;
  };

  const notifyEndIfEmpty = async (groupId, call) => {
    if (!call || call.participants.size !== 0) {
      return;
    }

    const endedAt = new Date();

    const duration = call.answeredAt
      ? Math.max(
        0,
        Math.floor(
          (endedAt.getTime() - call.answeredAt.getTime()) / 1000
        )
      )
      : 0;

    const finalStatus = call.answeredAt
      ? "completed"
      : call.rejectedMembers.size > 0
        ? "rejected"
        : "missed";

    await saveGroupCallHistory(call, {
      callStatus: finalStatus,
      callDuration: duration,
      callEndedAt: endedAt,
    });

    io.to(getCallRoom(groupId)).emit("group-call-ended", {
      callId: call.callId,
      reason: "Everyone left the call.",
    });

    activeGroupCalls.delete(groupId);
  };

  // GROUP CHAT JOIN

  socket.on("join-group", async ({ groupId } = {}) => {
    try {
      const userId = getUserId();
      const key = normalizeId(groupId);

      if (!validId(userId) || !validId(key)) {
        throw new Error("Invalid user or group ID.");
      }

      await getGroup(key, userId);

      socket.join(`group:${key}`);

      socket.emit("group-joined", {
        success: true,
        groupId: key,
      });

    } catch (error) {
      socket.emit("group-error", {
        message: error.message,
      });
    }
  });

  socket.on("leave-group", ({ groupId } = {}) => {
    const key = normalizeId(groupId);

    if (validId(key)) {
      socket.leave(`group:${key}`);
    }
  });

  // GROUP MESSAGE

  socket.on("send-group-message", async (data = {}, ack) => {
    try {
      const userId = getUserId();
      const groupId = normalizeId(data.groupId);
      const messageText =
        typeof data.text === "string" ? data.text.trim() : "";

      if (!validId(userId) || !validId(groupId) || !messageText) {
        throw new Error("Invalid group message data.");
      }

      await getGroup(groupId, userId);

      let replyTo = null;

      if (data.replyTo) {
        if (!validId(data.replyTo)) {
          throw new Error("Invalid reply message ID.");
        }

        const original = await GroupMessage.findOne({
          _id: data.replyTo,
          groupId,
        });

        if (!original) {
          throw new Error("Reply message not found.");
        }

        replyTo = data.replyTo;
      }

      const saved = await GroupMessage.create({
        groupId,
        senderId: userId,
        text: messageText,
        messageType: "text",
        replyTo,
      });

      const populated = await GroupMessage.findById(saved._id)
        .populate("senderId", "name fullName email profilePic")
        .populate({
          path: "replyTo",
          populate: {
            path: "senderId",
            select: "name fullName email",
          },
        })
        .lean();

      await Group.findByIdAndUpdate(groupId, {
        $set: { updatedAt: new Date() },
      });

      io.to(`group:${groupId}`).emit(
        "receive-group-message",
        populated
      );

      respond(ack, {
        success: true,
        message: populated,
      });

    } catch (error) {
      console.error("Group message error:", error);

      respond(ack, {
        success: false,
        message: error.message,
      });
    }
  });

  // START GROUP VOICE CALL


  socket.on("start-group-call", async (data = {}, ack) => {

    try {
      const userId = getUserId();
      const groupId = normalizeId(data.groupId);

      const callType =
        data.callType === "audio" ? "audio" : "video";

      if (!validId(userId) || !validId(groupId)) {
        throw new Error("Invalid user or group ID.");
      }

      if (data.userId && normalizeId(data.userId) !== userId) {
        throw new Error("User ID does not match socket user.");
      }

      const group = await getGroup(groupId, userId);

      if (activeGroupCalls.has(groupId)) {
        throw new Error("A group call is already active.");
      }

      const members = [
        ...new Set(
          (group.members || [])
            .map(normalizeId)
            .filter(validId)
        ),
      ];

      if (!members.includes(userId)) {
        throw new Error("Caller is not a group member.");
      }

      const callId = crypto.randomUUID();
      const startedAt = new Date();

      // Save exactly one call-history record in MongoDB.
      const callMessage = await GroupMessage.create({
        groupId,
        senderId: userId,
        text:
          callType === "video"
            ? "Group video call"
            : "Group voice call",
        messageType: "call",
        callId,
        callType,
        callStatus: "ringing",
        callDuration: 0,
        callStartedAt: startedAt,
      });

      console.log("GROUP CALL HISTORY CREATED:", {
        messageId: callMessage._id,
        callId,
        callType,
      });

      const call = {
        callId,
        messageId: callMessage._id,
        groupId,
        callType,
        hostId: userId,
        participants: new Set([userId]),
        invitedMembers: new Set(
          members.filter((id) => id !== userId)
        ),
        rejectedMembers: new Set(),
        startedAt,
        answeredAt: null,
      };

      activeGroupCalls.set(groupId, call);

      socket.join(userId);
      socket.join(getCallRoom(groupId));

      // Notify every other group member
      for (const memberId of call.invitedMembers) {
        io.to(memberId).emit("incoming-group-call", {
          callId,
          groupId,
          callerId: userId,
          hostId: userId,
          groupName: group.name || "Group",
          callType,
        });
      }

      // Send the saved call card to members in group chat
      const populated = await GroupMessage.findById(callMessage._id)
        .populate("senderId", "name fullName username email profilePic")
        .lean();

      io.to(`group:${groupId}`).emit(
        "receive-group-message",
        populated
      );

      respond(ack, {
        success: true,
        callId,
        groupId,
        hostId: userId,
        callType,
        participants: [userId],
        invitedMembers: [...call.invitedMembers],
      });
    } catch (error) {
      console.error("Start group call error:", error);
      respond(ack, {
        success: false,
        message: error.message,
      });
    }
  });
  // ACCEPT GROUP CALL
  socket.on("join-group-call", async (data = {}, ack) => {
    try {
      const userId = getUserId();
      const groupId = normalizeId(data.groupId);
      const callId = String(data.callId || "");
      if (!validId(userId) || !validId(groupId)) {
        throw new Error("Invalid user or group ID.");
      }
      await getGroup(groupId, userId);
      const call = getCall(groupId, callId);
      if (!call) {
        throw new Error("Group call is no longer active.");
      }
      if (call.rejectedMembers.has(userId)) {
        throw new Error("You already rejected this invitation.");
      }
      if (
        !call.invitedMembers.has(userId) &&
        !call.participants.has(userId)
      ) {
        throw new Error("You were not invited to this call.");
      }
      if (call.participants.has(userId)) {
        throw new Error("You are already in this call.");
      }
      socket.join(userId);
      socket.join(getCallRoom(groupId));
      call.invitedMembers.delete(userId);
      call.participants.add(userId)
      if (!call.answeredAt) {
        call.answeredAt = new Date();
        await saveGroupCallHistory(call, {
          callStatus: "accepted",
          callAnsweredAt: call.answeredAt,
        });
      }
      const existingParticipants = [...call.participants].filter(
        (id) => id !== userId
      );
      io.to(getCallRoom(groupId)).emit(
        "group-call-participant-joined",
        {
          callId,
          userId,
        }
      );

      console.log("MEMBER JOINED CALL:", userId);

      respond(ack, {
        success: true,
        callId,
        groupId,
        hostId: call.hostId,
        participants: [...call.participants],
        existingParticipants,
      });

    } catch (error) {
      console.error("Join group call error:", error);

      respond(ack, {
        success: false,
        message: error.message,
      });
    }
  });


  // REJECT GROUP CALL
  socket.on("reject-group-call", async ({ groupId, callId } = {}, ack) => {
    try {
      const userId = getUserId();
      const key = normalizeId(groupId);
      const call = getCall(key, callId);

      if (!call || !call.invitedMembers.has(userId)) {
        return respond(ack, {
          success: false,
          message: "Invitation not found.",
        });
      }

      call.invitedMembers.delete(userId);
      call.rejectedMembers.add(userId);

      io.to(getCallRoom(key)).emit(
        "group-call-member-rejected",
        {
          callId,
          userId,
        }
      );

      // If every invited member rejected and only host remains,
      // close this call and save rejected history.
      if (
        call.invitedMembers.size === 0 &&
        call.participants.size === 1 &&
        !call.answeredAt
      ) {
        const endedAt = new Date();

        await saveGroupCallHistory(call, {
          callStatus: "rejected",
          callDuration: 0,
          callEndedAt: endedAt,
        });

        io.to(getCallRoom(key)).emit("group-call-ended", {
          callId,
          reason: "All invited members rejected the call.",
        });

        activeGroupCalls.delete(key);
      }

      respond(ack, { success: true });
    } catch (error) {
      console.error("Reject group call error:", error);

      respond(ack, {
        success: false,
        message: error.message,
      });
    }
  });

  // GROUP MESSAGE REACTIONS
  socket.on("react-to-group-message", async (data = {}, ack) => {
    try {
      const userId = getUserId();
      const groupId = normalizeId(data.groupId);
      const messageId = normalizeId(data.messageId);
      const emoji =
        typeof data.emoji === "string" ? data.emoji.trim() : "";

      if (
        !validId(userId) ||
        !validId(groupId) ||
        !validId(messageId) ||
        !emoji ||
        emoji.length > 20
      ) {
        throw new Error("Invalid reaction data.");
      }

      // Verify group membership
      await getGroup(groupId, userId);

      // Find message belonging to this group
      const message = await GroupMessage.findOne({
        _id: messageId,
        groupId,
      });

      if (!message) {
        throw new Error("Group message not found.");
      }

      if (message.deletedForEveryone) {
        throw new Error("Cannot react to a deleted message.");
      }

      if (!Array.isArray(message.reactions)) {
        message.reactions = [];
      }

      // Find this user's existing reaction
      const existingIndex = message.reactions.findIndex(
        (reaction) => normalizeId(reaction.userId) === userId
      );

      if (existingIndex !== -1) {
        const existingReaction = message.reactions[existingIndex];

        // Same emoji clicked again: remove reaction
        if (existingReaction.emoji === emoji) {
          message.reactions.splice(existingIndex, 1);
        } else {
          // Different emoji: replace existing reaction
          existingReaction.emoji = emoji;
          existingReaction.createdAt = new Date();
        }
      } else {
        // First reaction from this user
        message.reactions.push({
          userId,
          emoji,
          createdAt: new Date(),
        });
      }

      // Save reaction in MongoDB
      await message.save();

      const reactionData = {
        groupId,
        messageId,
        reactions: message.reactions.map((reaction) => ({
          userId: normalizeId(reaction.userId),
          emoji: reaction.emoji,
          createdAt: reaction.createdAt,
        })),
      };

      // Update all members in this group's chat room
      io.to(`group:${groupId}`).emit(
        "group-message-reaction-updated",
        reactionData
      );

      console.log("GROUP REACTION SAVED:", reactionData);

      respond(ack, {
        success: true,
        ...reactionData,
      });
    } catch (error) {
      console.error("GROUP REACTION ERROR:", error);

      socket.emit("group-reaction-error", {
        message: error.message || "Unable to save group reaction.",
      });

      respond(ack, {
        success: false,
        message: error.message,
      });
    }
  });

  // WEBRTC SIGNALING

  socket.on("group-call-signal", (data = {}) => {
    const userId = getUserId();
    const groupId = normalizeId(data.groupId);
    const targetId = normalizeId(data.toUserId);
    const signal = data.signal;

    const call = getCall(groupId, data.callId);

    if (
      !call ||
      !call.participants.has(userId) ||
      !call.participants.has(targetId) ||
      userId === targetId ||
      !socket.rooms.has(getCallRoom(groupId)) ||
      !signal ||
      !["offer", "answer", "ice-candidate"].includes(signal.type)
    ) {
      console.warn("Invalid group call signal:", {
        userId,
        targetId,
        groupId,
        callId: data.callId,
      });
      return;
    }

    io.to(targetId).emit("group-call-signal", {
      groupId,
      callId: call.callId,
      fromUserId: userId,
      signal,
    });
  });

  // REMOVE PARTICIPANT

  const removeParticipant = (groupId, userId, callId) => {
    const call = getCall(groupId, callId);

    if (!call || !call.participants.has(userId)) return;

    call.participants.delete(userId);

    io.to(getCallRoom(groupId)).emit(
      "group-call-participant-left",
      {
        callId,
        userId,
      }
    );

    if (call.hostId === userId && call.participants.size > 0) {
      call.hostId = [...call.participants][0];

      io.to(getCallRoom(groupId)).emit(
        "group-call-host-changed",
        {
          callId,
          hostId: call.hostId,
        }
      );
    }


    notifyEndIfEmpty(groupId, call).catch((error) => {
      console.error("Group call history update error:", error);
    });

  };


  // LEAVE CALL


  socket.on("leave-group-call", ({ groupId, callId } = {}, ack) => {
    const userId = getUserId();
    const key = normalizeId(groupId);
    const call = getCall(key, callId);

    if (!call || !call.participants.has(userId)) {
      return respond(ack, {
        success: false,
        message: "Call participant not found.",
      });
    }

    socket.leave(getCallRoom(key));

    removeParticipant(key, userId, call.callId);

    respond(ack, { success: true });
  });


  // END CALL FOR EVERYONE
  socket.on("end-group-call", async (data = {}, ack) => {
    try {
      const { groupId, callId, userId } = data;
      const key = normalizeId(groupId);
      const call = activeGroupCalls.get(key);

      if (!call || String(call.callId) !== String(callId)) {
        return ack?.({
          success: false,
          message: "Group call not found.",
        });
      }

      if (normalizeId(call.hostId) !== normalizeId(userId)) {
        return ack?.({
          success: false,
          message: "Only the host can end this call.",
        });
      }

      const endedAt = new Date();

      const duration = call.answeredAt
        ? Math.max(
          0,
          Math.floor(
            (endedAt.getTime() - call.answeredAt.getTime()) / 1000
          )
        )
        : 0;



      // Update MongoDB before removing active call
      await saveGroupCallHistory(call, {
        callStatus: call.answeredAt ? "completed" : "missed",
        callDuration: duration,
        callEndedAt: endedAt,
      });

      io.to(`group:${key}`).emit("group-call-ended", {
        callId: call.callId,
        reason: "Call ended by host.",
        groupId: key,
      });

      activeGroupCalls.delete(key);

      ack?.({ success: true });
    } catch (error) {
      console.error("End group call error:", error);

      ack?.({
        success: false,
        message: error.message,
      });
    }
  });




  // DISCONNECT

  socket.on("disconnect", () => {
    const userId = getUserId();

    if (!userId) return;

    // Check after Socket.IO has removed the disconnected socket.
    setImmediate(() => {
      const remainingSockets = io.sockets.adapter.rooms.get(userId);

      if (remainingSockets?.size) return;

      for (const [groupId, call] of activeGroupCalls.entries()) {
        call.invitedMembers.delete(userId);

        if (call.participants.has(userId)) {
          removeParticipant(groupId, userId, call.callId);
        }
      }
    });
  });
};
