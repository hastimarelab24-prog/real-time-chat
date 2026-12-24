
const mongoose = require("mongoose");

const Message = require("../module/message");
const GroupMessage = require("../module/groupMessage");
const Group = require("../module/group");

exports.getAllCalls = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    // PRIVATE CALL HISTORY
    const privateCalls = await Message.find({
      messageType: "call",
      $and: [
        {
          $or: [
            { senderId: userId },
            { receiverId: userId },
          ],
        },
        {
          deletedFor: { $ne: userId },
        },
      ],
    })
      .populate("senderId", "name email")
      .populate("receiverId", "name email")
      .lean();

    // GET GROUPS WHERE USER IS A MEMBER
    const userGroups = await Group.find({
      members: userId,
    })
      .select("_id name")
      .lean();

    const groupIds = userGroups.map((group) => group._id);

    // GROUP CALL HISTORY
    const groupCalls = groupIds.length
      ? await GroupMessage.find({
          groupId: { $in: groupIds },
          messageType: "call",
          deletedForEveryone: { $ne: true },
        })
          .populate("senderId", "name email")
          .populate("groupId", "name")
          .lean()
      : [];

    // FORMAT PRIVATE CALLS
    const formattedPrivateCalls = privateCalls.map((call) => ({
      ...call,
      callScope: "private",
      displayName:
        String(call.senderId?._id) === String(userId)
          ? call.receiverId?.name || "Unknown User"
          : call.senderId?.name || "Unknown User",
      direction:
        String(call.senderId?._id) === String(userId)
          ? "outgoing"
          : "incoming",
      sortDate: call.callStartedAt || call.createdAt,
    }));

    // FORMAT GROUP CALLS
    const formattedGroupCalls = groupCalls.map((call) => ({
      ...call,
      callScope: "group",
      displayName: call.groupId?.name || "Unknown Group",
      direction: "group",
      sortDate: call.callStartedAt || call.createdAt,
    }));

    // COMBINE BOTH HISTORIES
    const calls = [
      ...formattedPrivateCalls,
      ...formattedGroupCalls,
    ].sort(
      (a, b) =>
        new Date(b.sortDate || b.createdAt) -
        new Date(a.sortDate || a.createdAt)
    );

    return res.status(200).json({
      success: true,
      totalCalls: calls.length,
      calls,
    });
  } catch (error) {
    console.error("Get all calls error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to fetch call history",
    });
  }
};
