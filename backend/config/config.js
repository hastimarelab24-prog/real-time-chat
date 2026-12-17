
 const config ={ PORT:process.env.PORT || 5000, 
    APP_NAME:process.env.APP_NAME || "Real -time chat",
     NODE_ENV:process.env.NODE_ENV || "development",
    
    MONGODB_URI: process.env.MONGODB_URI || "mongodb://localhost:27017/RealTimeChat"}
 module.exports = config;