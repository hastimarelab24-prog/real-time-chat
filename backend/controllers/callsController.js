const mongoose = require("mongoose");
const Message = require("../module/message")
const GroupMessage = require("../module/groupMessage")
const Group = require("../module/group")


exports.getAllCalls = async (req, res) => {
    try {
        const { userId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false, messgae: "invalid user Id"
            })
        }
        // private call history
        const privateCalls = await Message.find({
            messageType: "call",
            $and: [{
                $or: [
                    { senderId: userId }, { receiverId: userId },
                ]
            }, {
                deleteFor: { $ne: userId }
            }]
        }).populate("senderId", "name email").populate("receiverId", "name email").lean();
        // get group where user is a member
        const userGroups = await Group.find({
            members: userId,
        })
            .select("_id name").lean();
        const groupIds = userGroups.map((g) => g._id);
        const groupCalls = groupIds.length ? await GroupMessage.find({
            groupID: { $in: groupIds },
            messageType: { $in: groupIds },
            messageType: "call",
            deletedForEveryOne: { $ne: true }
        })
            .populate("senderId", "name email").populate("groupId", "name").lean() : [];
        // fromat private calls
        const fromattedPrivateCalls = privateCalls.map((call) => ({
            ...call, callScope: "private",
            displayName: String(call.senderId?._id) === String(userId)
                ? call.receiverId?.name || "unkonwn user"
                : call.senderId?.name || "unkonwn user",
            direction: String(call.senderId?._id) === String(userId) ? "outgoing" : "incoming",
            sortDate: call.callStartedAt || call.createdAt,
        }))
        //   fromat group calls
        const formattedGroupCalls = groupCalls.map((call) => ({
            ...call, callScope: "group", displayName: call.groupId?.name || "unknow group",
            direction: "group",
            sortDate: call.callStartedAt || call.createdAt
        }))
        // combine both history 
        const calls = [
            ...fromattedPrivateCalls, ...formattedGroupCalls
        ].sort((a, b) => new Date(b.sortDate || b.createdAt) - new Date(a.sortDate || a.createdAt))
        return res.status(200).json({
            success: true, totalCalls: calls.length,
            calls,
        })
    } catch (err) {
        console.error("get all calls error", err);
        return res.status(500).json({
            success: false, message: err.message || "unable to fetch call histroy"
        })


    }
}