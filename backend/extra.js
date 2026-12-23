
  // HANDLE PRIVATE AND GROUP MESSAGE REACTIONS
  const updateMessageReactions = useCallback((data) => {
    if (!data?.messageId || !Array.isArray(data.reactions)) return;

    const messageId = String(data.messageId);

    if (data.groupId) {
      setGroupMessages((previous) =>
        previous.map((item) =>
          String(item._id) === messageId
            ? { ...item, reactions: data.reactions }
            : item
        )
      );
    } else {
      setMessages((previous) =>
        previous.map((item) =>
          getMessageId(item) === messageId
            ? { ...item, reactions: data.reactions }
            : item
        )
      );
    }
  }, [setMessages]);

  useEffect(() => {
    socket.on("message-reaction-updated", updateMessageReactions);
    socket.on("group-message-reaction-updated", updateMessageReactions);

    return () => {
      socket.off("message-reaction-updated", updateMessageReactions);
      socket.off("group-message-reaction-updated", updateMessageReactions);
    };
  }, [updateMessageReactions]);





const handleReactToMessage = useCallback((item, emoji) => {
  if (!item?._id || !senderId || !socket.connected) return;

  const groupId = selectedGroup?._id;

  socket.emit(
    groupId ? "react-to-group-message" : "react-to-message",
    {
      messageId: String(item._id),
      userId: String(senderId),
      emoji,
      ...(groupId ? { groupId: String(groupId) } : {}),
    }
  );
}, [senderId, selectedGroup?._id]);


// PRIVATE MESSAGE REACTIONS
socket.on("react-to-message", async ({ messageId, emoji } = {}) => {
  try {
    const userId = String(socket.userId || "");

    if (
      !userId ||
      !isValidId(userId) ||
      !isValidId(messageId) ||
      typeof emoji !== "string" ||
      !emoji.trim() ||
      emoji.length > 20
    ) {
      return socket.emit("reaction-error", {
        message: "Invalid reaction data",
      });
    }

    // Find the private message
    const message = await Message.findById(messageId);

    if (!message) {
      return socket.emit("reaction-error", {
        message: "Message not found",
      });
    }

    // Only sender or receiver can react
    const isParticipant =
      String(message.senderId) === userId ||
      String(message.receiverId) === userId;

    if (!isParticipant) {
      return socket.emit("reaction-error", {
        message: "You cannot react to this message",
      });
    }

    if (message.deletedForEveryone) {
      return socket.emit("reaction-error", {
        message: "Cannot react to a deleted message",
      });
    }


    if (!Array.isArray(message.reactions)) {
      message.reactions = [];
    }

    const existingIndex = message.reactions.findIndex(
      (reaction) => String(reaction.userId) === userId
    );

    if (existingIndex !== -1) {
      const existingReaction = message.reactions[existingIndex];

      if (existingReaction.emoji === emoji.trim()) {
        // Clicking the same emoji removes the reaction
        message.reactions.splice(existingIndex, 1);
      } else {
        // Replace the user's previous reaction
        existingReaction.emoji = emoji.trim();
        existingReaction.createdAt = new Date();
      }

      
    } else {
      // Add a new reaction
      message.reactions.push({
        userId,
        emoji: emoji.trim(),
        createdAt: new Date(),
      });
    }

    await message.save();

    const updatedMessage = await Message.findById(messageId)
      .select("_id senderId receiverId reactions");

    const reactionData = {
      messageId: String(updatedMessage._id),
      reactions: updatedMessage.reactions.map((reaction) => ({
        userId: String(reaction.userId),
        emoji: reaction.emoji,
        createdAt: reaction.createdAt,
      })),
    };

    // Notify both users and their connected devices
    io.to(String(message.senderId))
      .to(String(message.receiverId))
      .emit("message-reaction-updated", reactionData);

  } catch (error) {
    console.error("Private reaction error:", error);

    socket.emit("reaction-error", {
      message: "Unable to update reaction",
    });
  }
});
