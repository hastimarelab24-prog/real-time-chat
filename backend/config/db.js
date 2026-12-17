
const mongoose = require("mongoose");
const config = require("./config");

const connectDB = async () => {
    try {
        if (!config.MONGODB_URI) {
            throw new Error("MONGODB_URI is missing in .env");
        }

        const conn = await mongoose.connect(config.MONGODB_URI);

        console.log(
            "MongoDB Connected Successfully:",
            conn.connection.name
        );

    } catch (error) {
        console.error("MongoDB Connection Error:", error.message);
        throw error;
    }
};

module.exports = connectDB;
