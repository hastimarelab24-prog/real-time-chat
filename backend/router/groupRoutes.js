// routes/groupRoutes.js
const express = require("express");
const router = express.Router();

const {
  createGroup,
  leaveGroup,
  removeGroupMember,
  addGroupMember,
  getUserGroups,
} = require("../controllers/groupController");

const {
  getGroupMessages,
  deleteGroup,
} = require("../controllers/groupMessageController");

router.post("/", createGroup);
router.get("/user/:userId", getUserGroups);
router.post("/:groupId/members", addGroupMember);
router.delete("/:groupId/members/:memberId", removeGroupMember);
router.post("/:groupId/leave", leaveGroup);
router.get("/:groupId/messages", getGroupMessages);
router.delete("/:groupId", deleteGroup);

module.exports = router;