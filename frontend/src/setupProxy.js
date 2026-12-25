
const { createProxyMiddleware } = require("http-proxy-middleware");

module.exports = function (app) {

    // Backend API Proxy
    app.use(
        createProxyMiddleware({
            target: "http://localhost:5000",
            changeOrigin: true,
            pathFilter: "/api",
        })
    );

    // Socket.IO Proxy
    app.use(
        createProxyMiddleware({
            target: "http://localhost:5000",
            changeOrigin: true,
            ws: true,
            pathFilter: "/socket.io",
        })
    );
};
