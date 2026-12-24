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

const SOCKET_URL =
  process.env.REACT_APP_SOCKET_URL ||
  `${window.location.protocol}//${window.location.hostname}:5000`;

const socket = io(SOCKET_URL, {
  path: "/socket.io",
  autoConnect: false,
  transports: ["websocket", "polling"],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 20000,
  withCredentials: true,
});

socket.on("connect", () => {
  console.log("SOCKET CONNECTED:", socket.id);
});

socket.on("disconnect", (reason) => {
  console.log("SOCKET DISCONNECTED:", reason);
});

socket.on("connect_error", (error) => {
  console.error("SOCKET CONNECTION ERROR:", error.message);
});

// // DEBUG: Detect invalid Socket.IO listeners
// const originalOn = socket.on.bind(socket);

// socket.on = (event, listener) => {
//   if (typeof listener !== "function") {
//     console.error("INVALID SOCKET LISTENER:", {
//       event,
//       listener,
//       type: typeof listener,
//     });
//     console.trace("Invalid socket.on registration");
//     return socket;
//   }

//   return originalOn(event, listener);
// };

export default socket;
