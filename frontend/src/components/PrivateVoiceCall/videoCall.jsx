import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";
import AddCall from "./AddCall";

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

// A separate media element is needed for every remote participant.
const RemoteMedia = ({ stream, video, name }) => {
  const mediaRef = useRef(null);

  useEffect(() => {
    const element = mediaRef.current;
    if (!element || !stream) return;

    element.srcObject = stream;

    const playPromise = element.play?.();
    if (playPromise?.catch) {
      playPromise.catch((error) => {
        console.warn("Remote media autoplay was blocked:", error);
      });
    }

    return () => {
      if (element.srcObject === stream) {
        element.srcObject = null;
      }
    };
  }, [stream]);

  if (video) {
    return (
      <div className="relative min-h-0 overflow-hidden rounded-xl bg-gray-800">
        <video
          ref={mediaRef}
          autoPlay
          playsInline
          className="h-full min-h-40 w-full object-cover"
        />
        <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-xs text-white">
          {name}
        </span>
      </div>
    );
  }

  return (
    <audio
      ref={mediaRef}
      autoPlay
      playsInline
    />
  );
};

const VideoCall = ({
  socket,
  currentUser,
  receiverId,
  receiverName = "Contact",
  contacts = [],
}) => {
  const [callStatus, setCallStatus] = useState("idle");
  const [incomingCall, setIncomingCall] = useState(null);
  const [incomingInvite, setIncomingInvite] = useState(null);

  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [callType, setCallType] = useState("video");

  const [showAddPeople, setShowAddPeople] = useState(false);
  const [addingParticipants, setAddingParticipants] = useState(false);

  const [participants, setParticipants] = useState([]);
  const [remoteStreams, setRemoteStreams] = useState({});

  const localVideoRef = useRef(null);
  const localStreamRef = useRef(null);

  // One peer connection per remote user.
  const peerConnectionsRef = useRef(new Map());

  // ICE candidates are queued separately for each remote user.
  const pendingCandidatesRef = useRef(new Map());

  const peerUserRef = useRef(null);
  const callIdRef = useRef(null);
  const callTypeRef = useRef("video");
  const statusRef = useRef("idle");

  const myUserId = String(
    currentUser?.id ||
      currentUser?._id ||
      localStorage.getItem("userId") ||
      ""
  );

  const setStatus = useCallback((status) => {
    statusRef.current = status;
    setCallStatus(status);
  }, []);

  const getPeer = useCallback((userId) => {
    return peerConnectionsRef.current.get(String(userId));
  }, []);

  const getMedia = async (type) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Camera/microphone is not supported. Use localhost or HTTPS."
      );
    }

    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: true,
        video:
          type === "video"
            ? {
                facingMode: "user",
                width: { ideal: 640 },
                height: { ideal: 480 },
              }
            : false,
      });
    } catch (error) {
      console.error("Media access error:", error.name, error.message);

      if (error.name === "NotReadableError") {
        throw new Error(
          "Camera is busy. Close other apps using the camera and try again."
        );
      }

      if (error.name === "NotAllowedError") {
        throw new Error(
          "Camera/microphone permission denied. Please allow access."
        );
      }

      if (error.name === "NotFoundError") {
        throw new Error("Camera or microphone device not found.");
      }

      throw error;
    }
  };

  const attachLocalMedia = useCallback(() => {
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
  }, []);

  useEffect(() => {
    attachLocalMedia();
  }, [callStatus, attachLocalMedia]);

  const addPendingCandidates = useCallback(
    async (userId, peer) => {
      const id = String(userId);
      const queued = pendingCandidatesRef.current.get(id) || [];

      pendingCandidatesRef.current.set(id, []);

      for (const candidate of queued) {
        try {
          await peer.addIceCandidate(
            new RTCIceCandidate(candidate)
          );
        } catch (error) {
          console.error("Queued ICE candidate error:", error);
        }
      }
    },
    []
  );

  const createPeer = useCallback(
    (targetUserId, callId, signalingMode = "mesh") => {
      const targetId = String(targetUserId);

      const existingPeer = peerConnectionsRef.current.get(targetId);

      if (
        existingPeer &&
        existingPeer.connectionState !== "closed" &&
        existingPeer.signalingState !== "closed"
      ) {
        return existingPeer;
      }

      const peer = new RTCPeerConnection(ICE_SERVERS);

      peerConnectionsRef.current.set(targetId, peer);

      const localStream = localStreamRef.current;

      if (localStream) {
        localStream.getTracks().forEach((track) => {
          peer.addTrack(track, localStream);
        });
      }

      peer.ontrack = (event) => {
        const stream =
          event.streams?.[0] || new MediaStream([event.track]);

        setRemoteStreams((previous) => ({
          ...previous,
          [targetId]: stream,
        }));
      };

      peer.onicecandidate = (event) => {
        if (!event.candidate || !socket) return;

        const payload = {
          to: targetId,
          callId,
          candidate: event.candidate,
        };

        if (signalingMode === "legacy") {
          socket.emit("webrtc-ice-candidate", payload);
        } else {
          socket.emit("private-mesh-ice", payload);
        }
      };

      peer.onconnectionstatechange = () => {
        console.log(
          "Peer connection:",
          targetId,
          peer.connectionState
        );

        if (peer.connectionState === "connected") {
          setStatus("connected");
        }

        if (
          peer.connectionState === "failed" ||
          peer.connectionState === "closed"
        ) {
          setRemoteStreams((previous) => {
            const next = { ...previous };
            delete next[targetId];
            return next;
          });

          if (peer.connectionState === "failed") {
            console.error(
              "Peer connection failed for:",
              targetId
            );
          }
        }
      };

      return peer;
    },
    [socket, setStatus]
  );

  const closeAllPeers = useCallback(() => {
    peerConnectionsRef.current.forEach((peer) => {
      try {
        peer.ontrack = null;
        peer.onicecandidate = null;
        peer.onconnectionstatechange = null;
        peer.close();
      } catch (error) {
        console.warn("Peer cleanup error:", error);
      }
    });

    peerConnectionsRef.current.clear();
    pendingCandidatesRef.current.clear();
    setRemoteStreams({});
  }, []);

  const stopMedia = useCallback(() => {
    closeAllPeers();

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
      localStreamRef.current = null;
    }

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    setIsMuted(false);
    setIsCameraOff(false);
  }, [closeAllPeers]);

  const resetCall = useCallback(() => {
    stopMedia();

    peerUserRef.current = null;
    callIdRef.current = null;
    callTypeRef.current = "video";

    setIncomingCall(null);
    setIncomingInvite(null);
    setParticipants([]);
    setCallType("video");
    setStatus("idle");
  }, [stopMedia, setStatus]);

  const isCurrentCall = useCallback((data) => {
    return (
      data &&
      String(data.callId) === String(callIdRef.current)
    );
  }, []);

  // Original one-to-one outgoing call.
  const startCall = async (type) => {
    if (statusRef.current !== "idle") return;

    const targetUserId = String(receiverId || "");

    if (!myUserId || !targetUserId) {
      alert("User information is missing.");
      return;
    }

    if (myUserId === targetUserId) {
      alert("You cannot call yourself.");
      return;
    }

    if (!socket?.connected) {
      alert("Socket disconnected. Please reconnect.");
      socket?.connect();
      return;
    }

    try {
      setStatus("calling");
      setCallType(type);
      callTypeRef.current = type;

      const stream = await getMedia(type);
      localStreamRef.current = stream;
      attachLocalMedia();

      const newCallId =
        `${myUserId}-${targetUserId}-${Date.now()}`;

      callIdRef.current = newCallId;
      peerUserRef.current = targetUserId;

      setParticipants([myUserId, targetUserId]);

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

  // Accept original one-to-one call.
  const acceptCall = async () => {
    if (!incomingCall) return;

    const call = incomingCall;

    try {
      const type = call.callType || "video";
      const stream = await getMedia(type);

      localStreamRef.current = stream;
      peerUserRef.current = String(call.from);
      callIdRef.current = String(call.callId);
      callTypeRef.current = type;

      setParticipants([myUserId, String(call.from)]);
      setCallType(type);
      setIncomingCall(null);
      setStatus("connecting");

      attachLocalMedia();

      socket.emit("accept-call", {
        to: call.from,
        callId: call.callId,
      });
    } catch (error) {
      console.error("Accept call error:", error);

      socket.emit("reject-call", {
        to: call.from,
        callId: call.callId,
      });

      resetCall();
      alert(error.message || "Unable to accept call.");
    }
  };

  const rejectCall = () => {
    if (!incomingCall) return;

    socket.emit("reject-call", {
      to: incomingCall.from,
      callId: incomingCall.callId,
    });

    resetCall();
  };

  // Accept a new participant invitation into an already-running call.
  const acceptInvite = async () => {
    if (!incomingInvite || !socket?.connected) return;

    const invite = incomingInvite;

    try {
      const stream = await getMedia(invite.callType || "video");

      localStreamRef.current = stream;
      callIdRef.current = String(invite.callId);
      callTypeRef.current = invite.callType || "video";
      peerUserRef.current = String(invite.from);

      setCallType(callTypeRef.current);
      setIncomingInvite(null);
      setStatus("connecting");

      attachLocalMedia();

      socket.timeout(10000).emit(
        "accept-group-call-invite",
        {
          callId: invite.callId,
          name: currentUser?.name || currentUser?.username || "Participant",
        },
        async (error, response) => {
          if (error || !response?.success) {
            console.error("Accept invite failed:", error || response);
            alert(
              response?.message ||
                "Unable to join this call. Please try again."
            );
            resetCall();
            return;
          }

          const existingIds = [
            ...new Set(
              (response.participants || [])
                .map(String)
                .filter((id) => id && id !== myUserId)
            ),
          ];

          setParticipants([
            myUserId,
            ...existingIds,
          ]);

          // The joining participant initiates one peer connection
          // to each person already in the call.
          for (const participantId of existingIds) {
            try {
              const peer = createPeer(
                participantId,
                invite.callId,
                "mesh"
              );

              const offer = await peer.createOffer();
              await peer.setLocalDescription(offer);

              socket.emit("private-mesh-offer", {
                to: participantId,
                callId: invite.callId,
                offer,
              });
            } catch (peerError) {
              console.error(
                "Could not connect to participant:",
                participantId,
                peerError
              );
            }
          }
        }
      );
    } catch (error) {
      console.error("Join call error:", error);
      alert(error.message || "Unable to join call.");
      resetCall();
    }
  };

  const rejectInvite = () => {
    if (!incomingInvite) return;

    socket.emit("reject-group-call-invite", {
      callId: incomingInvite.callId,
    });

    setIncomingInvite(null);
  };

  // Invite additional users.
  const handleAddParticipants = async (selectedUserIds) => {
    if(!socket){
        throw new Error("socket instance not found")
    }
    if (!socket?.connected) {
      throw new Error("Socket disconnected. Please reconnect.");
    }

    if (!callIdRef.current) {
      throw new Error("Call ID not found.");
    }

    if (statusRef.current !== "connected") {
      throw new Error("Wait until the call is connected.");
    }

    const validIds = [
      ...new Set(
        (Array.isArray(selectedUserIds) ? selectedUserIds : [])
          .map(String)
          .filter(
            (id) =>
              id &&
              id !== myUserId &&
              !participants.includes(id)
          )
      ),
    ];

    if (!validIds.length) {
      throw new Error("Please select at least one new participant.");
    }

    setAddingParticipants(true);
    const request = {
        callId:String(callIdRef.current),
        participantIds:validIds,
    }
    console.log("invitation request",request);
    console.log("socket id",socket.id);
    console.log("socket connected",socket.connected);
    
    try {
      const response = await new Promise((resolve, reject) => {
        socket.timeout(20000).emit(
          "invite-call-participants",
          {
            callId: callIdRef.current,
            participantIds: validIds,
          },
          (error, result) => {
            if (error) {
              reject(
                new Error("Server did not respond to the invitation.")
              );
              return;
            }

            resolve(result);
          }
        );
      });

      if (!response?.success) {
        throw new Error(
          response?.message || "Unable to invite participants."
        );
      }

      if (!response.invited?.length) {
        throw new Error(
          response.message || "No eligible online users found."
        );
      }

      setShowAddPeople(false);

      alert(
        `${response.invited.length} invitation(s) sent successfully.`
      );
    } finally {
      setAddingParticipants(false);
    }
  };

  const endCall = () => {
    if (callIdRef.current && socket?.connected) {
      // The backend will notify every participant in this call.
      socket.emit("end-call", {
        callId: callIdRef.current,
      });
    }

    resetCall();
  };

  const toggleMute = () => {
    const stream = localStreamRef.current;
    if (!stream) return;

    const tracks = stream.getAudioTracks();
    tracks.forEach((track) => {
      track.enabled = !track.enabled;
    });

    setIsMuted(tracks.length > 0 ? !tracks[0].enabled : false);
  };

  const toggleCamera = () => {
    const stream = localStreamRef.current;
    if (!stream) return;

    const tracks = stream.getVideoTracks();
    if (!tracks.length) return;

    tracks.forEach((track) => {
      track.enabled = !track.enabled;
    });

    setIsCameraOff(!tracks[0].enabled);
  };

  // Socket listeners.
  useEffect(() => {
    if (!socket || !myUserId) return;

    const joinCurrentUser = () => {
      if (!socket.connected) return;

      socket.timeout(5000).emit("join", myUserId, (error, response) => {
        if (error || !response?.success) {
          console.error(
            "Private call socket join failed:",
            error || response
          );
          return;
        }

        console.log("Private call socket joined:", response);
      });
    };

    const onIncomingCall = (data) => {
      if (!data?.from || !data?.callId) return;

      if (statusRef.current !== "idle") {
        socket.emit("reject-call", {
          to: data.from,
          callId: data.callId,
        });
        return;
      }

      peerUserRef.current = String(data.from);
      callIdRef.current = String(data.callId);
      callTypeRef.current = data.callType || "video";

      setIncomingCall(data);
      setCallType(callTypeRef.current);
      setStatus("ringing");
    };

    const onCallAccepted = async (data) => {
      if (!isCurrentCall(data)) return;

      try {
        setStatus("connecting");

        const peer = createPeer(
          data.from,
          data.callId,
          "legacy"
        );

        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);

        socket.emit("webrtc-offer", {
          to: data.from,
          callId: data.callId,
          offer,
        });
      } catch (error) {
        console.error("Create one-to-one offer error:", error);
        endCall();
      }
    };

    const onCallRejected = (data) => {
      if (!isCurrentCall(data)) return;

      alert("Your call was rejected.");
      resetCall();
    };

    const onLegacyOffer = async (data) => {
      if (!isCurrentCall(data) || !data.offer) return;

      try {
        const peer = createPeer(
          data.from,
          data.callId,
          "legacy"
        );

        await peer.setRemoteDescription(
          new RTCSessionDescription(data.offer)
        );

        await addPendingCandidates(data.from, peer);

        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);

        socket.emit("webrtc-answer", {
          to: data.from,
          callId: data.callId,
          answer,
        });
      } catch (error) {
        console.error("One-to-one offer handling error:", error);
        endCall();
      }
    };

    const onLegacyAnswer = async (data) => {
      if (!isCurrentCall(data) || !data.answer) return;

      try {
        const peer = getPeer(data.from);
        if (!peer) return;

        await peer.setRemoteDescription(
          new RTCSessionDescription(data.answer)
        );

        await addPendingCandidates(data.from, peer);
      } catch (error) {
        console.error("One-to-one answer handling error:", error);
      }
    };

    const onLegacyIce = async (data) => {
      if (!isCurrentCall(data) || !data.candidate) return;

      try {
        const peer = getPeer(data.from);

        if (!peer || !peer.remoteDescription) {
          const id = String(data.from);
          const queued = pendingCandidatesRef.current.get(id) || [];

          queued.push(data.candidate);
          pendingCandidatesRef.current.set(id, queued);
          return;
        }

        await peer.addIceCandidate(
          new RTCIceCandidate(data.candidate)
        );
      } catch (error) {
        console.error("One-to-one ICE error:", error);
      }
    };

    // New multiparty mesh offer.
    const onMeshOffer = async (data) => {
      if (
        !isCurrentCall(data) ||
        !data.from ||
        !data.offer
      ) {
        return;
      }

      try {
        const peer = createPeer(
          data.from,
          data.callId,
          "mesh"
        );

        await peer.setRemoteDescription(
          new RTCSessionDescription(data.offer)
        );

        await addPendingCandidates(data.from, peer);

        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);

        socket.emit("private-mesh-answer", {
          to: data.from,
          callId: data.callId,
          answer,
        });
      } catch (error) {
        console.error("Mesh offer handling error:", error);
      }
    };

    const onMeshAnswer = async (data) => {
      if (
        !isCurrentCall(data) ||
        !data.from ||
        !data.answer
      ) {
        return;
      }

      try {
        const peer = getPeer(data.from);
        if (!peer) return;

        await peer.setRemoteDescription(
          new RTCSessionDescription(data.answer)
        );

        await addPendingCandidates(data.from, peer);
      } catch (error) {
        console.error("Mesh answer handling error:", error);
      }
    };

    const onMeshIce = async (data) => {
      if (
        !isCurrentCall(data) ||
        !data.from ||
        !data.candidate
      ) {
        return;
      }

      try {
        const peer = getPeer(data.from);

        if (!peer || !peer.remoteDescription) {
          const id = String(data.from);
          const queued = pendingCandidatesRef.current.get(id) || [];

          queued.push(data.candidate);
          pendingCandidatesRef.current.set(id, queued);
          return;
        }

        await peer.addIceCandidate(
          new RTCIceCandidate(data.candidate)
        );
      } catch (error) {
        console.error("Mesh ICE error:", error);
      }
    };

    const onIncomingInvite = (data) => {
      if (!data?.callId || !data?.from) return;

      if (statusRef.current !== "idle" || incomingCall) {
        socket.emit("reject-group-call-invite", {
          callId: data.callId,
        });
        return;
      }

      setIncomingInvite(data);
    };

    const onParticipantJoined = (data) => {
      if (!isCurrentCall(data) || !data.participant?.userId) return;

      const newUserId = String(data.participant.userId);

      setParticipants((previous) =>
        previous.includes(newUserId)
          ? previous
          : [...previous, newUserId]
      );
    };

    const onParticipantRejected = (data) => {
      if (!isCurrentCall(data)) return;

      console.log("Invitation rejected by:", data.userId);
    };

    const onCallEnded = (data) => {
      if (!isCurrentCall(data)) return;
      resetCall();
    };

    const onCallMissed = (data) => {
      if (!isCurrentCall(data)) return;

      alert(data.message || "User is offline.");
      resetCall();
    };

    const onCallError = (data) => {
      console.error("Private call server error:", data);
      alert(data?.message || "Unable to start call.");
      resetCall();
    };

    socket.on("connect", joinCurrentUser);
    socket.on("incoming-call", onIncomingCall);
    socket.on("call-accepted", onCallAccepted);
    socket.on("call-rejected", onCallRejected);

    socket.on("webrtc-offer", onLegacyOffer);
    socket.on("webrtc-answer", onLegacyAnswer);
    socket.on("webrtc-ice-candidate", onLegacyIce);

    socket.on("private-mesh-offer", onMeshOffer);
    socket.on("private-mesh-answer", onMeshAnswer);
    socket.on("private-mesh-ice", onMeshIce);

    socket.on("incoming-call-invite", onIncomingInvite);
    socket.on("private-call-participant-joined", onParticipantJoined);
    socket.on("private-call-participant-rejected", onParticipantRejected);

    socket.on("call-ended", onCallEnded);
    socket.on("call-missed", onCallMissed);
    socket.on("call-error", onCallError);

    if (socket.connected) {
      joinCurrentUser();
    } else {
      socket.connect();
    }

    return () => {
      socket.off("connect", joinCurrentUser);
      socket.off("incoming-call", onIncomingCall);
      socket.off("call-accepted", onCallAccepted);
      socket.off("call-rejected", onCallRejected);

      socket.off("webrtc-offer", onLegacyOffer);
      socket.off("webrtc-answer", onLegacyAnswer);
      socket.off("webrtc-ice-candidate", onLegacyIce);

      socket.off("private-mesh-offer", onMeshOffer);
      socket.off("private-mesh-answer", onMeshAnswer);
      socket.off("private-mesh-ice", onMeshIce);

      socket.off("incoming-call-invite", onIncomingInvite);
      socket.off(
        "private-call-participant-joined",
        onParticipantJoined
      );
      socket.off(
        "private-call-participant-rejected",
        onParticipantRejected
      );

      socket.off("call-ended", onCallEnded);
      socket.off("call-missed", onCallMissed);
      socket.off("call-error", onCallError);

      stopMedia();
    };
  }, [
    socket,
    myUserId,
    incomingCall,
    isCurrentCall,
    createPeer,
    getPeer,
    addPendingCandidates,
    resetCall,
    stopMedia,
    setStatus,
  ]);

  const remoteEntries = Object.entries(remoteStreams);

  return (
    <div className="video-call-component">
      {/* Initial private call buttons */}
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

      {/* Original one-to-one incoming call */}
      {incomingCall && callStatus === "ringing" && (
        <div className="incoming-call-overlay">
          <div className="incoming-call-box">
            <div className="incoming-call-icon">
              {incomingCall.callType === "video" ? "📹" : "📞"}
            </div>

            <h3>
              Incoming {incomingCall.callType || "audio"} call
            </h3>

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

      {/* New participant invitation */}
      {incomingInvite && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
            <div className="text-4xl">📞</div>
            <h3 className="mt-3 text-lg font-bold text-slate-800">
              Call invitation
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {incomingInvite.callerName || "A participant"} invited you to join a{" "}
              {incomingInvite.callType || "video"} call.
            </p>

            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={rejectInvite}
                className="rounded-xl bg-red-600 px-5 py-2.5 font-semibold text-white"
              >
                Reject
              </button>

              <button
                type="button"
                onClick={acceptInvite}
                className="rounded-xl bg-green-600 px-5 py-2.5 font-semibold text-white"
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active call window */}
      {callStatus !== "idle" && callStatus !== "ringing" && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/90 p-3 sm:p-6">
          <div className="flex h-full max-h-[850px] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-gray-950 shadow-2xl">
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

              <div className="text-right">
                <span
                  className={`text-sm font-medium ${
                    callStatus === "connected"
                      ? "text-green-400"
                      : "text-yellow-400"
                  }`}
                >
                  ● {callStatus}
                </span>

                <p className="text-xs text-gray-400">
                  {participants.length} participants
                </p>
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-gray-900 p-3">
              {callType === "video" ? (
                <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto sm:grid-cols-2">
                  {remoteEntries.length === 0 && (
                    <div className="flex items-center justify-center text-sm text-gray-300">
                      Waiting for participants...
                    </div>
                  )}

                  {remoteEntries.map(([userId, stream]) => (
                    <RemoteMedia
                      key={userId}
                      stream={stream}
                      video
                      name={
                        userId === String(receiverId)
                          ? receiverName
                          : `Participant ${userId.slice(-5)}`
                      }
                    />
                  ))}
                </div>
              ) : (
                <>
                  <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-white">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-blue-600 text-3xl font-bold">
                      {receiverName?.charAt(0)?.toUpperCase() || "U"}
                    </div>

                    <p className="text-gray-300">
                      {callStatus === "connected"
                        ? "Voice call connected"
                        : "Connecting voice call..."}
                    </p>

                    {remoteEntries.map(([userId, stream]) => (
                      <RemoteMedia
                        key={userId}
                        stream={stream}
                        video={false}
                        name={`Participant ${userId.slice(-5)}`}
                      />
                    ))}
                  </div>
                </>
              )}

              {/* Local preview */}
              <div className="absolute bottom-4 right-4 z-10 h-28 w-36 overflow-hidden rounded-xl border-2 border-white/70 bg-gray-800 shadow-xl sm:h-36 sm:w-48">
                {callType === "video" && (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full -scale-x-100 object-cover"
                  />
                )}

                <span className="absolute bottom-1 left-2 rounded bg-black/60 px-2 py-1 text-xs text-white">
                  You
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 border-t border-white/10 bg-gray-950 px-3 py-5">
              <button
                type="button"
                onClick={toggleMute}
                className={`rounded-full px-5 py-3 text-sm font-semibold text-white ${
                  isMuted ? "bg-yellow-600" : "bg-gray-700"
                }`}
              >
                {isMuted ? "🔇 Unmute" : "🎙 Mute"}
              </button>

              <button
                type="button"
                onClick={() => setShowAddPeople(true)}
                disabled={callStatus !== "connected"}
                className="rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                ➕ Add People
              </button>

              {callType === "video" && (
                <button
                  type="button"
                  onClick={toggleCamera}
                  className={`rounded-full px-5 py-3 text-sm font-semibold text-white ${
                    isCameraOff ? "bg-yellow-600" : "bg-gray-700"
                  }`}
                >
                  {isCameraOff ? "📷 Camera On" : "📷 Camera Off"}
                </button>
              )}

              <button
                type="button"
                onClick={endCall}
                className="rounded-full bg-red-600 px-7 py-3 text-sm font-bold text-white"
              >
                ☎ End Call
              </button>
            </div>
          </div>
        </div>
      )}

      <AddCall
        isOpen={showAddPeople}
        onClose={() => setShowAddPeople(false)}
        contacts={contacts}
        existingParticipantIds={participants}
        onAddParticipants={handleAddParticipants}
        loading={addingParticipants}
      />
    </div>
  );
};

export default VideoCall;