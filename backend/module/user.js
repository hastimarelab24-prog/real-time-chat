 const mongoose = require("mongoose");

 const userSchema = new mongoose.Schema(
    {
        name:{
            type:String,required:true,trim:true, minlength:2, maxlength:50,
        },
        email:{
            type:String,required:true,unique:true,lowercase:true,trim:true,match:/^[^\s@]+@[^\s@]+\.[^\s@]+$/
        },
        password:{
            type:String,required:true,
        },
        phone:{
            type:String,default:"",required:true,trim:true,unique:true
        },
        isOnline:{
            type:Boolean,default:false,
        },lastSeen:{
            type:Date,default:null,
        }
    },{
        timestamps:true
    }
 )

 module.exports = mongoose.model("user",userSchema)