function errorMiddleware(err,req,res,next) {
    console.error("Error",err.message);
    res.status(err.statusCode || 500).json({success:false,message: err.message || 'internal server error'})
    
}

module.exports = errorMiddleware;