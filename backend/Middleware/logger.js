
function logger(req, res, next) {
    console.log("Request Method:", req.method);
    console.log("Request URL:", req.url);
    console.log("Request Time:", new Date());

    next();
}

module.exports = logger;
