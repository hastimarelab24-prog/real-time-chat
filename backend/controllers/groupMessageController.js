
const mongoose = require("mongoose");
const Group = require("../module/group");
const GroupMessage = require("../module/groupMessage");

exports.getGroupMessages = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { userId } = req.query;

    if (
      !mongoose.Types.ObjectId.isValid(groupId) ||
      !mongoose.Types.ObjectId.isValid(userId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid group ID or user ID.",
      });
    }

    const group = await Group.findById(groupId)
      .select("_id members")
      .lean();

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found.",
      });
    }

    const isMember = (group.members || []).some(
      (member) => String(member) === String(userId)
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: "You are not a member of this group.",
      });
    }

    const messages = await GroupMessage.find({
      groupId: new mongoose.Types.ObjectId(groupId),
    })
      .populate(
        "senderId",
        "name fullName username email profilePic"
      )
      .populate({
        path: "replyTo",
        populate: {
          path: "senderId",
          select: "name fullName username email",
        },
      })
      .sort({ createdAt: 1 })
      .lean();

    const callHistory = messages.filter(
      (message) => message.messageType === "call"
    );

    console.log("GROUP API TOTAL:", messages.length);
    console.log("GROUP API CALL HISTORY:", callHistory.length);

    return res.status(200).json({
      success: true,
      totalMessages: messages.length,
      totalCallHistory: callHistory.length,
      messages,
      callHistory,
    });
  } catch (error) {
    console.error("Get group messages error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch group messages.",
      error: error.message,
    });
  }
};

// DELETE GROUP
exports.deleteGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    const {userId} = req.body || {};
    if(!mongoose.Types.ObjectId.isValid(groupId)){
      return res.status(400).json({
        success:false,message:"invalid group id."
      })
    }

    if (!mongoose.Types.ObjectId.isValidId(userId)) {
      return res.status(400).json({
        success: false,
        message: "valid user ID  is required.",
      });
    }

    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found.",
      });
    }
    const creatorId = String(group.createdBy?._id || group.createdBy || "")
    if(creatorId !== String(userId)){
      return res.status(403).json({
        success:false,message:"only the group create can delete this group"
      })
    }

    await GroupMessage.deleteMany({ groupId });
    await Group.findByIdAndDelete(groupId);

    return res.status(200).json({
      success: true,
      message: "Group deleted successfully.",
    });
  } catch (error) {
    console.error("Delete group error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
