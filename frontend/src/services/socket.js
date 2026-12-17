// import { io } from "socket.io-client";

// const socket = io(window.location.origin,
// // io("http://192.168.1.10:5000", 
//     {
//         path:"/socket.io",
//     autoConnect: false,
//     transports: ["websocket", "polling"],
//     reconnection: true,
//     reconnectionAttempts: 10,
//     reconnectionDelay: 1000
// });

// export default socket;


import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
  path: "/socket.io",
  autoConnect: false,
  transports: ["websocket", "polling"],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});

socket.on("connect", () => {
  console.log("Socket connected:", socket.id);
});

socket.on("connect_error", (error) => {
  console.error("Socket connection error:", error.message);
});

socket.on("disconnect", (reason) => {
  console.log("Socket disconnected:", reason);
});

// DEBUG: Detect invalid Socket.IO listeners
const originalOn = socket.on.bind(socket);

socket.on = (event, listener) => {
  if (typeof listener !== "function") {
    console.error("INVALID SOCKET LISTENER:", {
      event,
      listener,
      type: typeof listener,
    });
    console.trace("Invalid socket.on registration");
    return socket;
  }

  return originalOn(event, listener);
};

export default socket;
