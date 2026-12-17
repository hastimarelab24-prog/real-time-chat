
// import React, { useEffect, useState } from "react";
// import { useNavigate, useParams } from "react-router-dom";
// import socket from "../services/socket";
// import API from "../services/api";

// function Chat() {
//     const { receiverId } = useParams();
//     const navigate = useNavigate();

//     const senderId = localStorage.getItem("userId") || "";
//     const currentUserName = localStorage.getItem("username") || "You";

//     const [contacts, setContacts] = useState([]);
//     const [receiver, setReceiver] = useState(null);
//     const [messages, setMessages] = useState([]);
//     const [text, setText] = useState("");
//     const [search, setSearch] = useState("");
//     const [isTyping, setIsTyping] = useState(false);
//     const [connected, setConnected] = useState(false);
//     const [loadingContacts, setLoadingContacts] = useState(true);
//     const [error, setError] = useState("");

//     // 1. FETCH ALL CONTACTS
//     useEffect(() => {
//         let active = true;

//         const fetchContacts = async () => {
//             try {
//                 const res = await API.get("/users?limit=50");

//                 const allUsers = res.data.users || [];

//                 const otherUsers = allUsers.filter((user) => {
//                     const id = user._id || user.id;
//                     return String(id) !== String(senderId);
//                 });

//                 if (active) {
//                     setContacts(otherUsers);
//                 }

//             } catch (err) {
//                 console.log(
//                     "Contacts error:",
//                     err.response?.data || err.message
//                 );

//                 if (active) {
//                     setError("Unable to load contacts");
//                 }
//             } finally {
//                 if (active) {
//                     setLoadingContacts(false);
//                 }
//             }
//         };

//         if (senderId) {
//             fetchContacts();
//         } else {
//             setLoadingContacts(false);
//         }

//         return () => {
//             active = false;
//         };
//     }, [senderId]);


//     // 2. FETCH SELECTED RECEIVER AND CHAT HISTORY
//     useEffect(() => {
//         if (!senderId || !receiverId) {
//             setReceiver(null);
//             setMessages([]);
//             return;
//         }

//         let active = true;

//         setReceiver(null);
//         setMessages([]);
//         setIsTyping(false);
//         setError("");

//         const fetchChat = async () => {
//             try {
//                 const [userResponse, historyResponse] = await Promise.all([
//                     API.get(`/users/${receiverId}`),
//                     API.get(`/messages/history/${senderId}/${receiverId}`)
//                 ]);

//                 if (!active) return;

//                 setReceiver(userResponse.data.user);
//                 setMessages(historyResponse.data.messages || []);

//             } catch (err) {
//                 console.log(
//                     "Chat loading error:",
//                     err.response?.data || err.message
//                 );

//                 if (active) {
//                     setError(
//                         err.response?.data?.message ||
//                         "Unable to load chat"
//                     );
//                 }
//             }
//         };

//         // Join selected private chat room
//         const joinRoom = () => {
//             if (!active) return;

//             setConnected(true);

//             socket.emit("join", senderId);

//             socket.emit("join-chat", {
//                 userId: senderId,
//                 receiverId
//             });
//         };

//         const disconnect = () => {
//             setConnected(false);
//         };

//         const receiveMessage = (message) => {
//             if (!active) return;

//             setMessages((previous) => {
//                 const exists = previous.some(
//                     (item) => String(item._id) === String(message._id)
//                 );

//                 if (exists) return previous;

//                 return [...previous, message];
//             });
//         };

//         const typing = (data) => {
//             if (String(data.userId) !== String(senderId)) {
//                 setIsTyping(true);
//             }
//         };

//         const stopTyping = (data) => {
//             if (String(data.userId) !== String(senderId)) {
//                 setIsTyping(false);
//             }
//         };

//         const handleError = (data) => {
//             setError(data.message || "Message could not be sent");
//         };

//         socket.on("connect", joinRoom);
//         socket.on("disconnect", disconnect);
//         socket.on("receive-message", receiveMessage);
//         socket.on("typing", typing);
//         socket.on("stop-typing", stopTyping);
//         socket.on("message-error", handleError);

//         if (socket.connected) {
//             joinRoom();
//         } else {
//             socket.connect();
//         }

//         fetchChat();

//         return () => {
//             active = false;

//             socket.off("connect", joinRoom);
//             socket.off("disconnect", disconnect);
//             socket.off("receive-message", receiveMessage);
//             socket.off("typing", typing);
//             socket.off("stop-typing", stopTyping);
//             socket.off("message-error", handleError);

//             socket.emit("stop-typing", {
//                 userId: senderId,
//                 receiverId
//             });
//         };

//     }, [senderId, receiverId]);

//     // 3. SEND MESSAGE
//     const sendMessage = () => {
//         if (!text.trim() || !receiverId) return;

//         if (!socket.connected) {
//             setError("Socket is disconnected");
//             return;
//         }

//         setError("");

//         socket.emit("send-message", {
//             senderId,
//             receiverId,
//             text: text.trim()
//         });

//         socket.emit("stop-typing", {
//             userId: senderId,
//             receiverId
//         });

//         setText("");
//     };

//     // 4. HANDLE INPUT / TYPING
//     const handleChange = (e) => {
//         const value = e.target.value;

//         setText(value);

//         if (!socket.connected || !receiverId) return;

//         socket.emit(
//             value.trim() ? "typing" : "stop-typing",
//             {
//                 userId: senderId,
//                 receiverId
//             }
//         );
//     };

//     // 5. SEARCH CONTACTS
//     const filteredContacts = contacts.filter((user) => {
//         const value = search.toLowerCase();

//         return (
//             user.name?.toLowerCase().includes(value) ||
//             user.phone?.toLowerCase().includes(value) ||
//             user.email?.toLowerCase().includes(value)
//         );
//     });

//     if (!senderId) {
//         return <h2>Please login first</h2>;
//     }

//     return (
//         <div style={{
//             display: "flex",
//             height: "85vh",
//             maxWidth: "1200px",
//             margin: "20px auto",
//             border: "1px solid #ddd",
//             borderRadius: "10px",
//             overflow: "hidden",
//             fontFamily: "Arial, sans-serif"
//         }}>

//             {/* LEFT SIDEBAR */}
//             <div style={{
//                 width: "320px",
//                 minWidth: "250px",
//                 borderRight: "1px solid #ddd",
//                 background: "#f8fafc",
//                 display: "flex",
//                 flexDirection: "column"
//             }}>

//                 <div style={{
//                     padding: "18px",
//                     background: "#075e54",
//                     color: "white"
//                 }}>
//                     <h2 style={{ margin: 0 }}>Chats</h2>
//                     <p style={{ marginBottom: 0 }}>
//                         Logged in: {currentUserName}
//                     </p>
//                 </div>

//                 <div style={{ padding: "12px" }}>
//                     <input
//                         type="text"
//                         placeholder="Search name or number..."
//                         value={search}
//                         onChange={(e) => setSearch(e.target.value)}
//                         style={{
//                             width: "100%",
//                             boxSizing: "border-box",
//                             padding: "11px",
//                             border: "1px solid #ddd",
//                             borderRadius: "8px"
//                         }}
//                     />
//                 </div>

//                 <div style={{
//                     flex: 1,
//                     overflowY: "auto"
//                 }}>

//                     {loadingContacts && <p>Loading contacts...</p>}

//                     {!loadingContacts && filteredContacts.length === 0 && (
//                         <p style={{ padding: "15px" }}>
//                             No other users found.
//                         </p>
//                     )}

//                     {filteredContacts.map((user) => {
//                         const id = user._id || user.id;
//                         const selected =
//                             String(receiverId) === String(id);

//                         return (
//                             <div
//                                 key={id}
//                                 onClick={() => navigate(`/chat/${id}`)}
//                                 style={{
//                                     padding: "15px",
//                                     cursor: "pointer",
//                                     background: selected ? "#dbeafe" : "white",
//                                     borderBottom: "1px solid #eee"
//                                 }}
//                             >
//                                 <strong>{user.name}</strong>

//                                 <p style={{
//                                     margin: "5px 0",
//                                     color: "#64748b",
//                                     fontSize: "13px"
//                                 }}>
//                                     {user.phone || "Number not added"}
//                                 </p>

//                                 <small style={{ color: "#64748b" }}>
//                                     {user.email}
//                                 </small>
//                             </div>
//                         );
//                     })}
//                 </div>
//             </div>

//             {/* RIGHT CHAT PANEL */}
//             <div style={{
//                 flex: 1,
//                 display: "flex",
//                 flexDirection: "column",
//                 minWidth: 0,
//                 background: "#fff"
//             }}>

//                 {!receiverId ? (
//                     <div style={{
//                         flex: 1,
//                         display: "flex",
//                         justifyContent: "center",
//                         alignItems: "center",
//                         color: "#64748b"
//                     }}>
//                         <h2>Select a user to start chatting</h2>
//                     </div>
//                 ) : (
//                     <>
//                         {/* CHAT HEADER */}
//                         <div style={{
//                             padding: "15px 20px",
//                             borderBottom: "1px solid #ddd",
//                             background: "#f8fafc"
//                         }}>
//                             <h3 style={{ margin: 0 }}>
//                                 {receiver?.name || "Loading..."}
//                             </h3>

//                             <small>
//                                 {receiver?.phone || ""}
//                                 {" | "}
//                                 {connected ? "Connected" : "Disconnected"}
//                             </small>
//                         </div>

//                         {/* MESSAGES */}
//                         <div style={{
//                             flex: 1,
//                             overflowY: "auto",
//                             padding: "20px",
//                             background: "#efeae2"
//                         }}>

//                             {messages.map((msg) => {
//                                 const messageSender =
//                                     msg.sender?._id ||
//                                     msg.sender?.id ||
//                                     msg.sender;

//                                 const mine =
//                                     String(messageSender) === String(senderId);

//                                 const senderName = mine
//                                     ? `You (${currentUserName})`
//                                     : (msg.sender?.name || "User");

//                                 return (
//                                     <div
//                                         key={msg._id}
//                                         style={{
//                                             display: "flex",
//                                             justifyContent: mine
//                                                 ? "flex-end"
//                                                 : "flex-start",
//                                             marginBottom: "12px"
//                                         }}
//                                     >
//                                         <div style={{
//                                             maxWidth: "70%",
//                                             padding: "10px 14px",
//                                             borderRadius: "10px",
//                                             background: mine
//                                                 ? "#d9fdd3"
//                                                 : "white",
//                                             color: "#111",
//                                             overflowWrap: "anywhere"
//                                         }}>
//                                             <strong style={{
//                                                 fontSize: "13px"
//                                             }}>
//                                                 {senderName}
//                                             </strong>

//                                             <p style={{
//                                                 margin: "6px 0"
//                                             }}>
//                                                 {msg.text}
//                                             </p>

//                                             <small style={{
//                                                 fontSize: "10px",
//                                                 color: "#64748b"
//                                             }}>
//                                                 {msg.createdAt
//                                                     ? new Date(msg.createdAt)
//                                                         .toLocaleTimeString()
//                                                     : ""}
//                                             </small>
//                                         </div>
//                                     </div>
//                                 );
//                             })}

//                             {messages.length === 0 && (
//                                 <p style={{ textAlign: "center" }}>
//                                     No messages. Start chatting!
//                                 </p>
//                             )}

//                             {isTyping && (
//                                 <p style={{ color: "#64748b" }}>
//                                     {receiver?.name || "User"} is typing...
//                                 </p>
//                             )}
//                         </div>

//                         {/* MESSAGE INPUT */}
//                         <div style={{
//                             display: "flex",
//                             gap: "10px",
//                             padding: "15px",
//                             borderTop: "1px solid #ddd"
//                         }}>
//                             <input
//                                 type="text"
//                                 value={text}
//                                 placeholder="Enter message..."
//                                 onChange={handleChange}
//                                 onKeyDown={(e) => {
//                                     if (e.key === "Enter") {
//                                         sendMessage();
//                                     }
//                                 }}
//                                 style={{
//                                     flex: 1,
//                                     minWidth: 0,
//                                     padding: "12px",
//                                     border: "1px solid #ddd",
//                                     borderRadius: "8px"
//                                 }}
//                             />

//                             <button
//                                 onClick={sendMessage}
//                                 disabled={!connected || !text.trim()}
//                                 style={{
//                                     padding: "10px 20px",
//                                     background: "#075e54",
//                                     color: "white",
//                                     border: "none",
//                                     borderRadius: "8px",
//                                     cursor: "pointer"
//                                 }}
//                             >
//                                 Send
//                             </button>
//                         </div>
//                     </>
//                 )}

//                 {error && (
//                     <p style={{
//                         color: "red",
//                         padding: "5px 15px"
//                     }}>
//                         {error}
//                     </p>
//                 )}
//             </div>
//         </div>
//     );
// }

// export default Chat;


import React, { useState, useRef, useEffect, useCallback } from "react";

const ICE_SERVERS = {
    iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
    ],
};

const VideoCall = ({
    socket,
    currentUser,
    receiverId,
    receiverName = "Contact",
}) => {
    const [callStatus, setCallStatus] = useState("idle");
    const [incomingCall, setIncomingCall] = useState(null);
    const [isMuted, setIsMuted] = useState(false);
    const [isCameraOff, setIsCameraOff] = useState(false);
    const [callType, setCallType] = useState("video");

    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);

    const peerRef = useRef(null);
    const localStreamRef = useRef(null);
    const remoteStreamRef = useRef(null);

    const pendingCandidatesRef = useRef([]);
    const peerUserRef = useRef(null);
    const callIdRef = useRef(null);
    const callTypeRef = useRef("video");
    const statusRef = useRef("idle");

    const setStatus = useCallback((status) => {
        statusRef.current = status;
        setCallStatus(status);
    }, []);

    const isCurrentCall = useCallback((data) => {
        return (
            data &&
            data.callId === callIdRef.current &&
            String(data.from) === String(peerUserRef.current)
        );
    }, []);

    const attachLocalVideo = useCallback(() => {
        if (localVideoRef.current && localStreamRef.current) {
            localVideoRef.current.srcObject = localStreamRef.current;
        }

        if (remoteVideoRef.current && remoteStreamRef.current) {
            remoteVideoRef.current.srcObject = remoteStreamRef.current;
        }
    }, []);

    useEffect(() => {
        attachLocalVideo();
    }, [callStatus, attachLocalVideo]);

    const stopMedia = useCallback(() => {
        if (peerRef.current) {
            peerRef.current.ontrack = null;
            peerRef.current.onicecandidate = null;
            peerRef.current.onconnectionstatechange = null;
            peerRef.current.close();
            peerRef.current = null;
        }

        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((track) => track.stop());
            localStreamRef.current = null;
        }

        if (remoteStreamRef.current) {
            remoteStreamRef.current.getTracks().forEach((track) => track.stop());
            remoteStreamRef.current = null;
        }

        if (localVideoRef.current) {
            localVideoRef.current.srcObject = null;
        }

        if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = null;
        }

        pendingCandidatesRef.current = [];
        setIsMuted(false);
        setIsCameraOff(false);
    }, []);

    const resetCall = useCallback(() => {
        stopMedia();

        peerUserRef.current = null;
        callIdRef.current = null;
        callTypeRef.current = "video";

        setIncomingCall(null);
        setCallType("video");
        setStatus("idle");
    }, [stopMedia, setStatus]);
const getMedia = async (type) => {
    if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
            "Camera/microphone is not supported. Use localhost or HTTPS."
        );
    }

    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: type === "video"
                ? {
                    facingMode: "user",
                    width: { ideal: 640 },
                    height: { ideal: 480 }
                }
                : false
        });

        return stream;

    } catch (error) {
        console.error(
            "Media access error:",
            error.name,
            error.message
        );

        if (error.name === "NotReadableError") {
            throw new Error(
                "Camera is busy or cannot start. Close other apps using the camera and try again."
            );
        }

        if (error.name === "NotAllowedError") {
            throw new Error(
                "Camera and microphone permission denied. Please allow access."
            );
        }

        if (error.name === "NotFoundError") {
            throw new Error(
                "Camera or microphone device not found."
            );
        }

        throw error;
    }
};

    const addPendingCandidates = async (peer) => {
        const candidates = [...pendingCandidatesRef.current];
        pendingCandidatesRef.current = [];

        for (const candidate of candidates) {
            try {
                await peer.addIceCandidate(new RTCIceCandidate(candidate));
            } catch (error) {
                console.error("Pending ICE candidate error:", error);
            }
        }
    };

    const createPeer = (targetUserId, callId) => {
        if (peerRef.current) {
            peerRef.current.close();
        }

        const peer = new RTCPeerConnection(ICE_SERVERS);
        peerRef.current = peer;
        const localStream = localStreamRef.current;

        if (localStream) {
            localStream.getTracks().forEach((track) => {
                peer.addTrack(track, localStream);
            });
        }

        peer.ontrack = (event) => {
            const stream = event.streams?.[0];

            if (stream) {
                remoteStreamRef.current = stream;

                if (remoteVideoRef.current) {
                    remoteVideoRef.current.srcObject = stream;
                }
            }
        };

        peer.onicecandidate = (event) => {
            if (event.candidate) {
                socket.emit("webrtc-ice-candidate", {
                    to: targetUserId,
                    callId,
                    candidate: event.candidate,
                });
            }
        };

        peer.onconnectionstatechange = () => {
            if (peer.connectionState === "connected") {
                setStatus("connected");
            }

            if (
                peer.connectionState === "failed" ||
                peer.connectionState === "closed"
            ) {
                resetCall();
            }
        };

        return peer;
    };

    // Start voice or video call
    const startCall = async (type) => {
        if (statusRef.current !== "idle") return;

        if (!currentUser?.id || !receiverId) {
            alert("User information is missing.");
            return;
        }
        if(!socket.connected){
            alert("socket is disconnected please reconnect");
            socket.connect();
            return;
        }

        try {
            const stream = await getMedia(type);

            localStreamRef.current = stream;

            const newCallId = `${currentUser.id}-${receiverId}-${Date.now()}`;

            callIdRef.current = newCallId;
            peerUserRef.current = String(receiverId);
            callTypeRef.current = type;

            setCallType(type);
            setStatus("calling");

            // Notify receiver. Receiver will see Accept / Reject.
            socket.emit("call-user", {
                to: receiverId,
                callId: newCallId,
                callType: type,
                callerName: currentUser.name || "Unknown User",
            });
        } catch (error) {
            console.error("Start call error:", error);
            alert(
                "Camera or microphone permission is required. Please check browser permissions."
            );
            resetCall();
        }
    };

    // Accept incoming call
   const acceptCall = async () => {
    if (!incomingCall) return;

    const call = incomingCall;

    try {
        const type = call.callType || "video";

        const stream = await getMedia(type);

        localStreamRef.current = stream;

        peerUserRef.current = String(call.from);
        callIdRef.current = call.callId;
        callTypeRef.current = type;

        setCallType(type);
        setIncomingCall(null);
        setStatus("connecting");

        socket.emit("accept-call", {
            to: call.from,
            callId: call.callId
        });

    } catch (error) {
        console.error("Accept call error:", error);

        socket.emit("reject-call", {
            to: call.from,
            callId: call.callId
        });

        resetCall();

        alert(error.message || "Unable to accept call.");
    }
};

    // Reject incoming call
    const rejectCall = () => {
        if (!incomingCall) return;

        socket.emit("reject-call", {
            to: incomingCall.from,
            callId: incomingCall.callId,
        });

        resetCall();
        setIncomingCall(null);
        setCallStatus("idle");
    };

    // End current call
    const endCall = () => {
        if (peerUserRef.current && callIdRef.current) {
            socket.emit("end-call", {
                to: peerUserRef.current,
                callId: callIdRef.current,
            });
        }

        resetCall();
    };

    const toggleMute = () => {
        const stream = localStreamRef.current;
        if (!stream) return;

        const audioTracks = stream.getAudioTracks();

        audioTracks.forEach((track) => {
            track.enabled = !track.enabled;
        });

        setIsMuted(audioTracks.length > 0 ? !audioTracks[0].enabled : false);
    };

    const toggleCamera = () => {
        const stream = localStreamRef.current;
        if (!stream) return;

        const videoTracks = stream.getVideoTracks();

        if (!videoTracks.length) return;

        videoTracks.forEach((track) => {
            track.enabled = !track.enabled;
        });

        setIsCameraOff(!videoTracks[0].enabled);
    };

    useEffect(() => {
        if (!socket || !currentUser?.id) return;
        const userId = String(currentUser.id);
        // join user personal socket io room
         const joinCurrentuser =()=>{
            socket.emit("join",userId);
            console.log("call socket joined",userId);
         }
        const onIncomingCall = (data) => {
            console.log("incoming call receoived",data);
            if(!data?.from || !data?.callId) { 
                console.error("invalid incoming call data");               
                return};
            if (statusRef.current !== "idle") {
                socket.emit("reject-call", {
                    to: data.from,
                    callId: data.callId,
                });
                return;
            }

            peerUserRef.current = String(data.from);
            callIdRef.current = data.callId;
            callTypeRef.current = data.callType || "video" ||"audio";

            setIncomingCall(data);
            setCallType(data.callType || "video"|| "audio");
            setStatus("ringing");
        };
          socket.on("connect", joinCurrentuser);
        socket.on("incoming-call", onIncomingCall);
 if(socket.connected){joinCurrentuser()}else{socket.connect()};
        const onCallAccepted = async (data) => {
            if (!isCurrentCall(data)) return;

            try {
                setStatus("connecting");

                const peer = createPeer(data.from, data.callId);
                const offer = await peer.createOffer();

                await peer.setLocalDescription(offer);

                socket.emit("webrtc-offer", {
                    to: data.from,
                    callId: data.callId,
                    offer,
                });
            } catch (error) {
                console.error("Create offer error:", error);
                endCall();
            }
        };

        const onCallRejected = (data) => {
            if (!isCurrentCall(data)) return;

            alert("Your call was rejected.");
            resetCall();
        };

        const onOffer = async (data) => {
            if (!isCurrentCall(data)) return;

            try {
                const peer = createPeer(data.from, data.callId);

                await peer.setRemoteDescription(
                    new RTCSessionDescription(data.offer)
                );

                await addPendingCandidates(peer);

                const answer = await peer.createAnswer();
                await peer.setLocalDescription(answer);

                socket.emit("webrtc-answer", {
                    to: data.from,
                    callId: data.callId,
                    answer,
                });
            } catch (error) {
                console.error("Offer handling error:", error);
                endCall();
            }
        };

        const onAnswer = async (data) => {
            if (!isCurrentCall(data)) return;

            try {
                const peer = peerRef.current;
                if (!peer) return;

                await peer.setRemoteDescription(
                    new RTCSessionDescription(data.answer)
                );

                await addPendingCandidates(peer);
            } catch (error) {
                console.error("Answer handling error:", error);
            }
        };

        const onIceCandidate = async (data) => {
            if (!isCurrentCall(data) || !data.candidate) return;

            try {
                const peer = peerRef.current;

                if (!peer || !peer.remoteDescription) {
                    pendingCandidatesRef.current.push(data.candidate);
                    return;
                }
                await peer.addIceCandidate(
                    new RTCIceCandidate(data.candidate)
                );
            } catch (error) {
                console.error("ICE candidate error:", error);
            }
        };

        const onCallEnded = (data) => {
            if (!isCurrentCall(data)) return;
            resetCall();
        };

      
        socket.on("call-accepted", onCallAccepted);
        socket.on("call-rejected", onCallRejected);
        socket.on("webrtc-offer", onOffer);
        socket.on("webrtc-answer", onAnswer);
        socket.on("webrtc-ice-candidate", onIceCandidate);
        socket.on("call-ended", onCallEnded);

        return () => {
                    socket.off("connect", joinCurrentuser);
            socket.off("incoming-call", onIncomingCall);
            socket.off("call-accepted", onCallAccepted);
            socket.off("call-rejected", onCallRejected);
            socket.off("webrtc-offer", onOffer);
            socket.off("webrtc-answer", onAnswer);
            socket.off("webrtc-ice-candidate", onIceCandidate);
            socket.off("call-ended", onCallEnded);

            stopMedia();
        };
    }, [socket, isCurrentCall, resetCall, setStatus, stopMedia,currentUser
        ?.id,
    ]);

    return (
        <div className="video-call-component">
            {/* Call buttons */}
            <div className="video-call-buttons">
                <button
                    type="button"
                    onClick={() => startCall("audio")}
                    disabled={callStatus !== "idle"}
                    className="call-button audio-call-button"
                >
                    📞 Voice Call
                </button>

                <button
                    type="button"
                    onClick={() => startCall("video")}
                    disabled={callStatus !== "idle"}
                    className="call-button video-call-button"
                >
                    📹 Video Call
                </button>
            </div>

            {/* Incoming call notification */}
            {incomingCall && callStatus === "ringing" && (
                <div className="incoming-call-overlay">
                    <div className="incoming-call-box">
                        <div className="incoming-call-icon">
                            {incomingCall.callType === "video" ? "📹" : "📞"}
                        </div>

                        <h3>Incoming {incomingCall.callType || "audio"} call</h3>

                        <p>
                            {incomingCall.callerName || "Someone"} is calling you...
                        </p>

                        <div className="incoming-call-actions">
                            <button
                                type="button"
                                className="accept-call-button"
                                onClick={acceptCall}
                            >
                                ✓ Accept
                            </button>

                            <button
                                type="button"
                                className="reject-call-button"
                                onClick={rejectCall}
                            >
                                ✕ Reject
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Active call window */}
            {callStatus !== "idle" && callStatus !== "ringing" && (
                <div className="active-call-overlay">
                    <div className="active-call-window">
                        <div className="active-call-header">
                            <div>
                                <strong>
                                    {callType === "video" ? "Video Call" : "Voice Call"}
                                </strong>

                                <small>
                                    {callStatus === "calling" && `Calling ${receiverName}...`}
                                    {callStatus === "connecting" && "Connecting..."}
                                    {callStatus === "connected" && "Connected"}
                                </small>
                            </div>

                            <span className="call-status-indicator">
                                {callStatus === "connected" ? "● Connected" : "●"}
                            </span>
                        </div>

                        {callType === "video" ? (
                            <div className="video-stream-container">
                                <video
                                    ref={remoteVideoRef}
                                    autoPlay
                                    playsInline
                                    className="remote-video"
                                />

                                <video
                                    ref={localVideoRef}
                                    autoPlay
                                    muted
                                    playsInline
                                    className="local-video"
                                />
                            </div>
                        ) : (
                            <div className="voice-call-display">
                                <div className="voice-call-avatar">
                                    {receiverName.charAt(0).toUpperCase()}
                                </div>

                                <h3>{receiverName}</h3>
                                <p>
                                    {callStatus === "connected"
                                        ? "Voice call connected"
                                        : "Calling..."}
                                </p>

                                <audio
                                    ref={remoteVideoRef}
                                    autoPlay
                                    playsInline
                                />
                            </div>
                        )}

                        <div className="active-call-controls">
                            <button
                                type="button"
                                onClick={toggleMute}
                                className={isMuted ? "control-active" : ""}
                            >
                                {isMuted ? "🔇 Unmute" : "🎙 Mute"}
                            </button>

                            {callType === "video" && (
                                <button
                                    type="button"
                                    onClick={toggleCamera}
                                    className={isCameraOff ? "control-active" : ""}
                                >
                                    {isCameraOff ? "📷 Camera On" : "📷 Camera Off"}
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={endCall}
                                className="end-call-button"
                            >
                                ☎ End Call
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default VideoCall;
