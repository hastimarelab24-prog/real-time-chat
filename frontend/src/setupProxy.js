const { createProxyMiddleware } = require("http-proxy-middleware");

module.exports = function (app) {

    // Backend API proxy
    app.use(
        createProxyMiddleware({
            pathFilter: "/api",
            target: "http://127.0.0.1:5000",
            changeOrigin: true
        })
    );

    // Socket.IO proxy
    app.use(
        createProxyMiddleware({
            pathFilter: "/socket.io",
            target: "http://127.0.0.1:5000",
            changeOrigin: true,
            ws: true
        })
    );
};
