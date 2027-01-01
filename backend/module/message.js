
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
    senderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: true
    },

    receiverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: true
    },

    text: {
        type: String,
        trim: true,
        default: ""
    },

    messageType: {
        type: String,
        enum: ["text", "image", "file", "call","audio"],
        default: "text"
    },

    status: {
        type: String,
        enum: ["sent", "delivered", "read"],
        default: "sent"
    },

    readAt: {
        type: Date,
        default: null
    },

    attachment: {
        url: { type: String, default: "" },
        name: { type: String, default: "" },
        type: { type: String, default: "" },
        size: { type: Number, default: 0 }
    },
   callRoomId:{
        type:String,default:null
    },
    callParticipants:[
        {
            type:mongoose.Schema.Types.ObjectId,ref:"user"
        },
    ],
    callId: {
        type: String, default: undefined
    },
    callType: {
        type: String, enum: ["audio", "video"], default: undefined
    },
    callStatus: {
        type: String, enum: ["ringing", "accepted", "completed", "rejected", "missed", "cancelled"], default: undefined
    },
    callDuration: {
        type: Number, default: 0,
    },
    callStartedAt: {
        type: Date, default: null
    },
    callAnsweredAt: {
        type: Date, default: null,
    },
    callEndedAt: {
        type: Date, default: null
    },
    replyTo: {
        type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null,
    },
    deletedFor: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "AuthUser"
        }
    ],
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

    deletedForEveryone: {
        type: Boolean,
        default: false
    },

    deletedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});
messageSchema.index({ callId: 1 }, { unique: true, sparse: true })

module.exports = mongoose.model("Message", messageSchema);
