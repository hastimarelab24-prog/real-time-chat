const mongoose  = require("mongoose");
// const message = require("../module/message");
const bcrypt = require("bcryptjs");
const User = require("../module/user");

// let users =[{id:1,name:"Hasti",email:"hasti@gmail.com"},{id:2,name:"viraj",email:"viraj@gmail.com"}]

//get all users
const getUsers=async(req,res)=>{
    try{
        const search = req.query.search || "";
        const limit =Math.min(50,Math.max(1,Number(req.query.limit) || 10));
         const filter = search ? {name :{ $regex:search,$options:"i"}} :{};

         const totalUsers = await User.countDocuments(filter);
        // const users = await User.find();
const users = await User.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit);
            // res.json({success:true,totalUsers ,users})

res.status(200).json({
    success: true,
    totalUsers:users.length,
    users
});
    } catch(err){
        res.status(500).json({success:false,message:err.message})
    }
    // res.status(200).json({success:true,totalUsers:users.length,users})
}



//get single user
const getUserById = async(req,res)=>{
    try{
    const {id} =req.params;
    // check mongodb objectId
    if(!mongoose.Types.ObjectId.isValid(id)){
        return res.status(400).json({success:false,message:"invalid user id"}) 
    }
    const user =await User.findById(id);
    if(!user){
        return res.status(404).json({success:false,message:"user nt found"})
    }
    res.status(200).json({success:true,user})
      }catch(err){
        res.status(500).json({message:err.message,success:false})
      }
}

//create user
// const createUser =async(req,res)=>{
//     try{

    
//     const{name,email,password} = req.body;
//     if(!name || !email || !password){
//         return res.status(400).json({success:false,message:"name and email required"})
//     }
//     const user = await User.create({name,email,password});
//     // const newUser ={id:Date.now(),name,email}
//     // users.push(newUser)
//     res.status(201).json({success:true,user})
// } catch(err){
//     res.status(400).json({success:false,message:err.code === 11000?"email already exists" : err.message})
// }
// }
const createUser = async (req, res) => {
    try {
        // console.log("Request Body:", req.body);

        const { name, email, password, phone } = req.body;

        if (!name || !email || !password || !phone) {
            return res.status(400).json({
                success: false,
                message: "all fields are required",
            
            });
        }

        const existingUser = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already exists"
            });
        }
        // hash password
        const hashPassword = await bcrypt.hash(password,10);

        const user = await User.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password:hashPassword,
            phone:phone.trim()
        });

        return res.status(201).json({
            success: true,
            message: "User created successfully",
            user:{id:user._id,name:user.name,email:user.email}
        });

    } catch (err) {
        console.log("Create User Error:", err.message);

        return res.status(400).json({
            success: false,
            message: err.message
        });
    }
};
//update user
const updateUser =async(req,res)=>{
    try{

  
    const {id} =req.params;
    if(!mongoose.Types.ObjectId.isValid(id)){
        return res.status(400).json({success:false,message:"invalid user id"})
    }
    const {name,email,age,isOnline}=req.body;
    const user = await User.findByIdAndUpdate(id,{name,email,age,isOnline},{new:true,runValidators:true})
    if(!user){
        return res.status(404).json({success:false,message:"user not found"})
    }


res.status(200).json({success:true,message :"user update successfully", user})
  }catch(err){
    res.status(400).json({message:err.message})
  }
}

//delete user

const deleteUser =async(req,res)=>{
    try{
        const {id} = req.params;
        if(!mongoose.Types.ObjectId.isValid(id)){
            return res.status(400).json({success:false,message:"invalid user id"})
        }
    // const id = Number(req.params.id)
    const user= await User.findByIdAndDelete(id);
    if(!user){
        return res.status(404).json({success:false,message:"user not found"})
    }
   
    res.status(200).json({success:true,message:"user deleted successfully"})
     }catch(err){
        res.status(500).json({message:err.message,success:false})
     }
}

// lginuser
const loginUser = async(req,res)=>{
    try{
        const{email,password}= req.body || {};
        if(!email || !password){
            return res.status(400).json({success:false,message:"email and pasword required"})
        }
        const user = await User.findOne({email:email.trim().toLowerCase()})
        if(!user){
            return res.status(404).json({success:false,message:"user mot found .please  register first"})
        }
const isMatch = await bcrypt.compare(password,user.password);
if(!isMatch){
    return res.status(401).json({success:false,message:'invalid password'})
}
return res.status(200).json({ success:true,message:'login succesful',user:{id:user._id,name:user.name,email:user.email}})
    }catch(err){
        return res.status(500).json({success:false,message:err.message})
    }
}
module.exports ={getUsers,getUserById,createUser,updateUser,deleteUser,loginUser}



