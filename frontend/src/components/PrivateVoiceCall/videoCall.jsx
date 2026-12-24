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
            String(data.callId) === String(callIdRef.current) &&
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

        peer.ontrack = async (event) => {
            console.log("remote track received", {
                kind: event.track?.kind, stream: event.streams?.length, readyState: event.track.readyState
            });

            const stream = event.streams?.[0] || new MediaStream([event.track]);
            remoteStreamRef.current = stream;
            if (remoteStreamRef.curren) {
                remoteStreamRef.current.srcObject = stream;
                try {
                    await remoteVideoRef.current.play();
                } catch (err) {
                    console.warn("remote video autoplay blocked", err);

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
            console.log("webrtc connection state", peer.connectionState);

            if (peer.connectionState === "connected") {
                setStatus("connected");
            }

            if (
                peer.connectionState === "failed" ||
                peer.connectionState === "closed"
            ) {
                console.error("webrtc connection failed");
                alert("call connection failed.please try again")
                resetCall();
            }
        };

        return peer;
    };

    // Start voice or video call
    const startCall = async (type) => {
        if (statusRef.current !== "idle") return;

        const myUserId = String(
            currentUser?.id ||
            currentUser?._id ||
            localStorage.getItem("userId") ||
            ""
        );

        const targetUserId = String(receiverId || "");

        if (!myUserId || !targetUserId) {
            alert("User information is missing.");
            return;
        }

        if (myUserId === targetUserId) {
            alert("You cannot call yourself.");
            return;
        }

        if (!socket.connected) {
            alert("Socket disconnected. Please reconnect.");
            socket.connect();
            return;
        }

        try {
            setStatus("calling")
            setCallType(type)
            const stream = await getMedia(type);
            localStreamRef.current = stream;
            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
            }
            const newCallId =
                `${myUserId}-${targetUserId}-${Date.now()}`;

            callIdRef.current = newCallId;
            peerUserRef.current = targetUserId;
            callTypeRef.current = type;

            setCallType(type);
            setStatus("calling");

            socket.emit("call-user", {
                to: targetUserId,
                callId: newCallId,
                callType: type,
                callerName: currentUser?.name || "Unknown User",
            });

        } catch (error) {
            console.error("Start call error:", error);
            alert(error.message || "Unable to start call.");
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
        if (!socket) return;

        const userId = String(
            currentUser?.id ||
            currentUser?._id ||
            localStorage.getItem("userId") ||
            ""
        );

        if (!userId) {
            console.error("Private call: user ID missing");
            return;
        }

        const joinCurrentuser = () => {
            if (!userId) {
                console.error("Private call: user ID missing");
                return;
            }

            if (!socket.connected) {
                console.warn("Socket is not connected yet.");
                return;
            }

            console.log("Joining private call socket:", userId);

            socket.timeout(5000).emit("join", userId, (err, response) => {
                if (err) {
                    console.error(
                        "Private call socket join acknowledgement timeout.",
                        err
                    );
                    return;
                }

                if (response?.success === true) {
                    console.log("PRIVATE CALL SOCKET JOIN SUCCESS:", {
                        userId: response.userId,
                        socketId: response.socketId,
                    });
                } else {
                    console.error("PRIVATE CALL SOCKET JOIN FAILED:", {
                        userId,
                        response,
                        message: response?.message || "No acknowledgement received",
                    });
                }
            });
        };

        const onIncomingCall = (data) => {
            console.log("Incoming call received:", data);

            if (!data?.from || !data?.callId) {
                console.error("Invalid incoming call data:", data);
                return;
            }

            if (statusRef.current !== "idle") {
                socket.emit("reject-call", {
                    to: data.from,
                    callId: data.callId,
                });
                return;
            }

            const incomingType =
                data.callType === "audio" ? "audio" : "video";

            peerUserRef.current = String(data.from);
            callIdRef.current = String(data.callId);
            callTypeRef.current = incomingType;

            setIncomingCall({
                ...data,
                callType: incomingType,
            });

            setCallType(incomingType);
            setStatus("ringing");
        };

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

        const onCallError = (data) => {
            console.error("Private call server error:", data);
            alert(data?.message || "Unable to start call.");
            resetCall();
        };

        const onCallMissed = (data) => {
            if (!isCurrentCall(data)) return;

            alert(data?.message || "User is offline.");
            resetCall();
        };

        // Register socket listeners
        socket.on("connect", joinCurrentuser);
        socket.on("incoming-call", onIncomingCall);
        socket.on("call-accepted", onCallAccepted);
        socket.on("call-rejected", onCallRejected);
        socket.on("webrtc-offer", onOffer);
        socket.on("webrtc-answer", onAnswer);
        socket.on("webrtc-ice-candidate", onIceCandidate);
        socket.on("call-ended", onCallEnded);
        socket.on("call-error", onCallError);
        socket.on("call-missed", onCallMissed);

        // Join if already connected, otherwise connect
        if (socket.connected) {
            joinCurrentuser();
        } else {
            socket.connect();
        }

        return () => {
            socket.off("connect", joinCurrentuser);
            socket.off("incoming-call", onIncomingCall);
            socket.off("call-accepted", onCallAccepted);
            socket.off("call-rejected", onCallRejected);
            socket.off("webrtc-offer", onOffer);
            socket.off("webrtc-answer", onAnswer);
            socket.off("webrtc-ice-candidate", onIceCandidate);
            socket.off("call-ended", onCallEnded);
            socket.off("call-error", onCallError);
            socket.off("call-missed", onCallMissed);

            stopMedia();
        };
    }, [
        socket,
        currentUser?.id,
        currentUser?._id,
        isCurrentCall,
        resetCall,
        setStatus,
        stopMedia,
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

            {/* Active call window */}
            {callStatus !== "idle" && callStatus !== "ringing" && (
                <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/90 p-3 sm:p-6">

                    <div className="flex h-full max-h-[850px] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-gray-950 shadow-2xl">

                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-white sm:px-6">
                            <div>
                                <h2 className="text-lg font-semibold">
                                    {callType === "video" ? "Video Call" : "Voice Call"}
                                </h2>

                                <p className="text-sm text-gray-400">
                                    {callStatus === "calling" && `Calling ${receiverName}...`}
                                    {callStatus === "connecting" && "Connecting..."}
                                    {callStatus === "connected" && "Connected"}
                                </p>
                            </div>

                            <span className={`text-sm font-medium ${callStatus === "connected"
                                    ? "text-green-400"
                                    : "text-yellow-400"
                                }`}>
                                ● {callStatus}
                            </span>
                        </div>

                        {/* Video area */}
                        {callType === "video" ? (
                            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-gray-900">

                                {/* Remote user's camera */}
                                <video
                                    ref={remoteVideoRef}
                                    autoPlay
                                    playsInline
                                    className="absolute inset-0 h-full w-full bg-gray-900 object-contain"
                                />

                                {/* Waiting for remote video */}
                                {!remoteStreamRef.current && (
                                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 text-white">
                                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gray-700 text-3xl">
                                            {receiverName?.charAt(0)?.toUpperCase() || "U"}
                                        </div>
                                        <p className="text-sm text-gray-300">
                                            Waiting for {receiverName}'s camera...
                                        </p>
                                    </div>
                                )}

                                {/* Your local camera */}
                                <div className="absolute bottom-4 right-4 z-10 h-28 w-36 overflow-hidden rounded-xl border-2 border-white/70 bg-gray-800 shadow-xl sm:bottom-6 sm:right-6 sm:h-44 sm:w-60">
                                    <video
                                        ref={localVideoRef}
                                        autoPlay
                                        muted
                                        playsInline
                                        className="h-full w-full -scale-x-100 object-cover"
                                    />

                                    <span className="absolute bottom-1 left-2 rounded bg-black/60 px-2 py-1 text-xs text-white">
                                        You
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 bg-gray-900 text-white">
                                <div className="flex h-28 w-28 items-center justify-center rounded-full bg-blue-600 text-4xl font-bold">
                                    {receiverName?.charAt(0)?.toUpperCase() || "U"}
                                </div>

                                <h3 className="text-xl font-semibold">
                                    {receiverName}
                                </h3>

                                <p className="text-gray-400">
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

                        {/* Call controls */}
                        <div className="flex flex-wrap items-center justify-center gap-3 border-t border-white/10 bg-gray-950 px-3 py-5">

                            <button
                                type="button"
                                onClick={toggleMute}
                                className={`rounded-full px-5 py-3 text-sm font-semibold text-white transition ${isMuted
                                        ? "bg-yellow-600 hover:bg-yellow-700"
                                        : "bg-gray-700 hover:bg-gray-600"
                                    }`}
                            >
                                {isMuted ? "🔇 Unmute" : "🎙 Mute"}
                            </button>

                            {callType === "video" && (
                                <button
                                    type="button"
                                    onClick={toggleCamera}
                                    className={`rounded-full px-5 py-3 text-sm font-semibold text-white transition ${isCameraOff
                                            ? "bg-yellow-600 hover:bg-yellow-700"
                                            : "bg-gray-700 hover:bg-gray-600"
                                        }`}
                                >
                                    {isCameraOff ? "📷 Camera On" : "📷 Camera Off"}
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={endCall}
                                className="rounded-full bg-red-600 px-7 py-3 text-sm font-bold text-white transition hover:bg-red-700"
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
