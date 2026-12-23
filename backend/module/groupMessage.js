const mongoose = require("mongoose");

const groupMessageSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "group",
      required: true,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    text: { type: String, default: "", trim: true },
    messageType: {
      type: String,
      enum: ["text", "image", "file", "audio", "video", "call"],
      default: "text",
    },
    callId: { type: String, default: undefined },
    callType: {
      type: String,
      enum: ["audio", "video"],
      default: undefined,
    },
    callStatus: {
      type: String,
      enum: [
        "ringing",
        "accepted",
        "rejected",
        "missed",
        "cancelled",
        "completed",
      ],
      default: undefined,
    },
    callDuration: { type: Number, default: 0 },
    callStartedAt: { type: Date, default: null },
    callAnsweredAt: { type: Date, default: null },
    callEndedAt: { type: Date, default: null },
    attachment: { type: mongoose.Schema.Types.Mixed, default: null },
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "groupMessage",
      default: null,
    },
    deliveredTo: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
    }],
    reactions: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "user",
          required: true,
        },
        emoji: {
          type: String,
          required: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    readBy: [{
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
      },
      readAt: { type: Date, default: Date.now },
    }],
    deletedForEveryone: { type: Boolean, default: false },
  },
  { timestamps: true }
);

groupMessageSchema.index({ groupId: 1, createdAt: 1 });
groupMessageSchema.index({ callId: 1 }, { unique: true, sparse: true });

module.exports =
  mongoose.models.groupMessage ||
  mongoose.model("groupMessage", groupMessageSchema);