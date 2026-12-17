
const mongoose = require("mongoose");

const Group = require("../module/group");
const GroupMessage = require("../module/groupMessage");

const getId = (value) =>
  String(value?._id || value || "");

const deleteGroup = async (req, res) => {
  try {
    const { groupId } = req.params;

    // Prefer the authenticated user ID.
    // The fallback supports your current userId-based API.
    const userId =
      req.user?._id ||
      req.user?.id ||
      req.body?.userId ||
      req.query?.userId;

    if (!mongoose.Types.ObjectId.isValid(groupId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid group ID",
      });
    }

    if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
      return res.status(401).json({
        success: false,
        message: "User authentication required",
      });
    }

    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found",
      });
    }

    // Only creator or group admin can delete.
    const isCreator = getId(group.createdBy) === String(userId);

    const isAdmin = Array.isArray(group.admins) &&
      group.admins.some(
        (admin) => getId(admin) === String(userId)
      );

    if (!isCreator && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Only group creator or admin can delete this group",
      });
    }

    // Delete all messages belonging to this group.
    const deletedMessages = await GroupMessage.deleteMany({
      groupId: group._id,
    });

    // Notify all connected group members before deleting.
    const io = req.app.get("io");

    if (io) {
      io.to(`group:${groupId}`).emit("group-deleted", {
        groupId: String(groupId),
        groupName: group.name,
        message: "This group has been deleted",
      });
    }

    // Delete group document.
    await Group.deleteOne({ _id: group._id });

    return res.status(200).json({
      success: true,
      message: "Group deleted successfully",
      groupId: String(groupId),
      deletedMessages: deletedMessages.deletedCount,
    });

  } catch (error) {
    console.error("Delete group error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete group",
      error: error.message,
    });
  }
};

module.exports = { deleteGroup };
