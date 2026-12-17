const mongoose = require("mongoose");
const Group = require("../module/group");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const populateGroup = (query) =>
  query
    .populate("createdBy", "name email")
    .populate("admins", "name email")
    .populate("members", "name email");

// CREATE GROUP
exports.createGroup = async (req, res) => {
  try {
    const {
      name,
      description = "",
      userId,
      members = [],
    } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Group name is required",
      });
    }

    if (!isValidId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (!Array.isArray(members)) {
      return res.status(400).json({
        success: false,
        message: "Members must be an array",
      });
    }

    const memberIds = [
      ...new Set([String(userId), ...members.map(String)]),
    ];

    if (!memberIds.every(isValidId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid member ID",
      });
    }

    const newGroup = await Group.create({
      name: name.trim(),
      description,
      createdBy: userId,
      admins: [userId],
      members: memberIds,
    });

    const group = await populateGroup(Group.findById(newGroup._id));

    return res.status(201).json({
      success: true,
      message: "Group created successfully",
      group,
    });
  } catch (err) {
    console.error("Create group error:", err);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// GET USER GROUPS
exports.getUserGroups = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!isValidId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const groups = await populateGroup(
      Group.find({ members: userId }).sort({ updatedAt: -1 })
    );

    return res.status(200).json({
      success: true,
      totalGroups: groups.length,
      groups,
    });
  } catch (err) {
    console.error("Get groups error:", err);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// ADD GROUP MEMBER
exports.addGroupMember = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { userId, memberId } = req.body;

    if (![groupId, userId, memberId].every(isValidId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ID",
      });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found",
      });
    }

    if (!group.admins.some((id) => String(id) === String(userId))) {
      return res.status(403).json({
        success: false,
        message: "Only group admin can add members",
      });
    }

    if (group.members.some((id) => String(id) === String(memberId))) {
      return res.status(409).json({
        success: false,
        message: "User is already a group member",
      });
    }

    group.members.push(memberId);
    await group.save();

    const result = await populateGroup(Group.findById(groupId));

    return res.status(200).json({
      success: true,
      message: "Member added successfully",
      group: result,
    });
  } catch (err) {
    console.error("Add group member error:", err);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// REMOVE GROUP MEMBER
exports.removeGroupMember = async (req, res) => {
  try {
    const { groupId, memberId } = req.params;
    const { userId } = req.body;

    if (![groupId, memberId, userId].every(isValidId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ID",
      });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found",
      });
    }

    if (!group.admins.some((id) => String(id) === String(userId))) {
      return res.status(403).json({
        success: false,
        message: "Only group admin can remove members",
      });
    }

    group.members = group.members.filter(
      (id) => String(id) !== String(memberId)
    );
    group.admins = group.admins.filter(
      (id) => String(id) !== String(memberId)
    );

    await group.save();

    const result = await populateGroup(Group.findById(groupId));

    return res.status(200).json({
      success: true,
      message: "Member removed successfully",
      group: result,
    });
  } catch (err) {
    console.error("Remove group member error:", err);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// LEAVE GROUP
exports.leaveGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { userId } = req.body;

    if (![groupId, userId].every(isValidId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ID",
      });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found",
      });
    }

    if (String(group.createdBy) === String(userId)) {
      return res.status(403).json({
        success: false,
        message: "Group creator must transfer ownership before leaving",
      });
    }

    group.members = group.members.filter(
      (id) => String(id) !== String(userId)
    );
    group.admins = group.admins.filter(
      (id) => String(id) !== String(userId)
    );

    await group.save();

    return res.status(200).json({
      success: true,
      message: "You left the group successfully",
    });
  } catch (err) {
    console.error("Leave group error:", err);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};