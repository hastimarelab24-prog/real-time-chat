
import { io } from "socket.io-client";

const socket = io(window.location.origin, {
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

export default socket;
