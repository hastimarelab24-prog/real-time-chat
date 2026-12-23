import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

const ICE_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

const normalizeId = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "object") {
    return String(value._id || value.id || value.userId || "").trim();
  }
  return String(value).trim();
};

const GroupCall = ({
  socket,
  group,
  groupId,
  currentUserId,
  groupName,
  members = [],
}) => {
  const userId = normalizeId(currentUserId || localStorage.getItem("userId"));
  const selectedGroupId = normalizeId(groupId || group?._id || group?.id);
  const resolvedGroupName =
    group?.name || groupName || group?.groupName || "Group";
  const resolvedMembers =
    Array.isArray(group?.members) && group.members.length > 0
      ? group.members
      : Array.isArray(members)
        ? members
        : [];

  const [incomingCall, setIncomingCall] = useState(null);
  const [active, setActive] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | connecting | incoming | active
  const [callType, setCallType] = useState("video"); // audio | video
  const [isHost, setIsHost] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [remoteStreams, setRemoteStreams] = useState([]);
  const [error, setError] = useState("");

  const localStreamRef = useRef(null);
  const localVideoRef = useRef(null);
  const peerConnections = useRef(new Map());
  const pendingCandidates = useRef(new Map());
  const callIdRef = useRef(null);
  const callTypeRef = useRef("video");
  const incomingCallRef = useRef(null);

  useEffect(() => {
    incomingCallRef.current = incomingCall;
  }, [incomingCall]);

  useEffect(() => {
    if (!active || callType !== "video") return;

    const video = localVideoRef.current;
    const stream = localStreamRef.current;

    if (!video || !stream) return;

    video.srcObject = stream;
    video.muted = true;
    video.autoplay = true;
    video.playsInline = true;

    video.play().catch((error) => {
      console.error("Local video play error:", error);
    });
  }, [active, callType, cameraOff]);

  const getMemberLabel = useCallback(
    (id) => {
      const targetId = normalizeId(id);
      if (!targetId) return "Member";
      if (targetId === userId) return "You";

      const match = resolvedMembers.find(
        (m) => normalizeId(m?._id || m?.id || m) === targetId
      );
      if (match && typeof match === "object") {
        return (
          match.name ||
          match.username ||
          match.email ||
          `Member ${targetId.slice(-4)}`
        );
      }

      const creatorId = normalizeId(group?.createdBy);
      if (creatorId && creatorId === targetId && group?.createdBy?.name) {
        return group.createdBy.name;
      }

      return `Member ${targetId.slice(-4)}`;
    },
    [resolvedMembers, group?.createdBy, userId]
  );

  // Emits socket event; resolves on ack OR immediately if server has no ack callback
  const emitEvent = useCallback(
    (eventName, payload, timeoutMs = 10000) =>
      new Promise((resolve, reject) => {
        if (!socket) {
          reject(new Error("Socket instance is missing."));
          return;
        }

        if (!socket.connected) {
          socket.connect();
        }

        const timer = setTimeout(() => {
          reject(new Error(`${eventName}: Server response timeout.`));
        }, timeoutMs);

        socket.emit(eventName, payload, (response) => {
          clearTimeout(timer);

          if (response?.success === false) {
            reject(
              new Error(response.message || `${eventName} failed.`)
            );
            return;
          }

          resolve(response || { success: true });
        });
      }),
    [socket]
  );

  const registerUser = useCallback(async () => {
    if (!userId) {
      throw new Error("Please log in again before starting a call.");
    }
    await emitEvent("join", userId, 800);
  }, [userId, emitEvent]);

 const getLocalMedia = useCallback(async (type) => {
  const wantsVideo = type === "video";
  const existingStream = localStreamRef.current;

  if (existingStream) {
    const hasAudio = existingStream
      .getAudioTracks()
      .some((track) => track.readyState === "live");

    const hasVideo = existingStream
      .getVideoTracks()
      .some((track) => track.readyState === "live");

    if (hasAudio && (!wantsVideo || hasVideo)) {
      return existingStream;
    }

    existingStream.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Camera access requires localhost or HTTPS.");
  }

  const audioConstraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  };

  if (wantsVideo) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: audioConstraints,
        video: {
          facingMode: { ideal: "user" },
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
      });

      localStreamRef.current = stream;
      setCameraOff(false);
      setError("");

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        localVideoRef.current.muted = true;
        localVideoRef.current.play().catch((err) => {
          if (err.name !== "AbortError") {
            console.error("Local video play error:", err);
          }
        });
      }

      return stream;
    } catch (cameraError) {
      console.error(
        "Camera start failed:",
        cameraError.name,
        cameraError.message
      );

      setCameraOff(true);

      try {
        const audioStream =
          await navigator.mediaDevices.getUserMedia({
            audio: audioConstraints,
            video: false,
          });

        localStreamRef.current = audioStream;

        setError(
          "Camera unavailable. Joined with microphone only."
        );

        return audioStream;
      } catch (audioError) {
        throw new Error(
          `Camera: ${cameraError.message}. Microphone: ${audioError.message}`
        );
      }
    }
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: audioConstraints,
    video: false,
  });

  localStreamRef.current = stream;
  setCameraOff(false);

  return stream;
}, []);

  const sendSignal = useCallback(
    (targetUserId, signal) => {
      if (!socket?.connected || !callIdRef.current) return;

      socket.emit("group-call-signal", {
        groupId: selectedGroupId,
        callId: callIdRef.current,
        userId,
        toUserId: normalizeId(targetUserId),
        signal,
      });
    },
    [socket, selectedGroupId, userId]
  );

  const closePeer = useCallback((peerId) => {
    const id = normalizeId(peerId);
    const pc = peerConnections.current.get(id);

    if (pc) {
      pc.ontrack = null;
      pc.onicecandidate = null;
      pc.onconnectionstatechange = null;
      pc.close();
      peerConnections.current.delete(id);
    }

    pendingCandidates.current.delete(id);
    setRemoteStreams((prev) => prev.filter((item) => item.userId !== id));
  }, []);

  const cleanup = useCallback(() => {
    peerConnections.current.forEach((pc) => {
      pc.ontrack = null;
      pc.onicecandidate = null;
      pc.onconnectionstatechange = null;
      pc.close();
    });

    peerConnections.current.clear();
    pendingCandidates.current.clear();

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    callIdRef.current = null;
    incomingCallRef.current = null;
    callTypeRef.current = "video";

    setIncomingCall(null);
    setActive(false);
    setIsHost(false);
    setMuted(false);
    setCameraOff(false);
    setParticipants([]);
    setRemoteStreams([]);
    setStatus("idle");
  }, []);

  const createPeer = useCallback(
    (peerId) => {
      const id = normalizeId(peerId);

      if (peerConnections.current.has(id)) {
        return peerConnections.current.get(id);
      }

      if (!localStreamRef.current) {
        throw new Error("Local media stream is not ready.");
      }

      const pc = new RTCPeerConnection(ICE_CONFIG);

      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal(id, {
            type: "ice-candidate",
            candidate: event.candidate,
          });
        }
      };

      pc.ontrack = (event) => {
        console.log("remote track receiver", {
          peerId: id,
          kind: event.track.kind,
          readyState: event.track.readyState,
          streams: event.streams

        });

        const stream =
          event.streams?.[0] || new MediaStream([event.track]);

        setRemoteStreams((prev) => {
          const exists = prev.some((item) => item.userId === id);
          if (exists) {
            return prev.map((item) =>
              item.userId === id ? { userId: id, stream } : item
            );
          }
          return [...prev, { userId: id, stream }];
        });
      };

      pc.onconnectionstatechange = () => {
        if (
          pc.connectionState === "failed" ||
          pc.connectionState === "closed" ||
          pc.connectionState === "disconnected"
        ) {
          closePeer(id);
        }
      };

      peerConnections.current.set(id, pc);
      return pc;
    },
    [sendSignal, closePeer]
  );

  const flushCandidates = useCallback(async (peerId, pc) => {
    const id = normalizeId(peerId);
    const candidates = pendingCandidates.current.get(id) || [];
    pendingCandidates.current.delete(id);

    for (const candidate of candidates) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error("ICE candidate error:", err);
      }
    }
  }, []);

  const createOffer = useCallback(
    async (peerId) => {
      const id = normalizeId(peerId);
      if (!id || id === userId) return;
      if (userId.localeCompare(id) >= 0) return;

      try {
        const pc = createPeer(id);
        if (pc.signalingState !== "stable") return;

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        sendSignal(id, {
          type: "offer",
          sdp: pc.localDescription,
        });
      } catch (err) {
        console.error("Create offer error:", err);
        setError("Unable to connect with a group member.");
      }
    },
    [userId, createPeer, sendSignal]
  );

  const handleSignal = useCallback(
    async (data) => {
      try {
        if (!callIdRef.current) return;
        if (String(data?.callId) !== String(callIdRef.current)) return;

        const peerId = normalizeId(data?.fromUserId);
        const signal = data?.signal;

        if (!peerId || peerId === userId || !signal?.type) return;

        let pc = peerConnections.current.get(peerId);

        if (signal.type === "offer") {
          pc = createPeer(peerId);

          if (pc.signalingState !== "stable") {
            const polite = userId.localeCompare(peerId) > 0;
            if (!polite) return;
            await pc.setLocalDescription({ type: "rollback" });
          }

          await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
          await flushCandidates(peerId, pc);

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);

          sendSignal(peerId, {
            type: "answer",
            sdp: pc.localDescription,
          });
        } else if (signal.type === "answer") {
          if (!pc || pc.signalingState !== "have-local-offer") return;

          await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
          await flushCandidates(peerId, pc);
        } else if (signal.type === "ice-candidate") {
          if (!signal.candidate) return;

          if (pc?.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
          } else {
            const pending = pendingCandidates.current.get(peerId) || [];
            pending.push(signal.candidate);
            pendingCandidates.current.set(peerId, pending);
          }
        }
      } catch (err) {
        console.error("Group call signal error:", err);
      }
    },
    [userId, createPeer, flushCandidates, sendSignal]
  );

  const startCall = async (type) => {
    try {
      setError("");

      if (!selectedGroupId) {
        throw new Error("Please select a group first.");
      }

      if (!userId) {
        throw new Error("Please log in again before calling.");
      }

      const normalizedType = type === "audio" ? "audio" : "video";

      callTypeRef.current = normalizedType;
      setCallType(normalizedType);
      setStatus("connecting");

      await registerUser();
      await getLocalMedia(normalizedType);

      const response = await emitEvent("start-group-call", {
        groupId: selectedGroupId,
        groupName: resolvedGroupName,
        userId,
        callType: normalizedType,
      });

      if (!response?.callId) {
        throw new Error("Server did not return a valid call ID.");
      }

      callIdRef.current = response.callId;

      setIsHost(true);
      setActive(true);
      setStatus("active");

      const initialParticipants = (response.participants || [userId])
        .map(normalizeId)
        .filter(Boolean);

      setParticipants([
        ...new Set([userId, ...initialParticipants]),
      ]);
    } catch (err) {
      console.error("Start group call error:", err);
      cleanup();
      setError(err.message || "Unable to start group call.");
    }
  };


  const acceptCall = async () => {
    const invitation = incomingCallRef.current;

    if (!invitation) return;

    try {
      setError("");

      const normalizedType =
        invitation.callType === "audio" ? "audio" : "video";

      callTypeRef.current = normalizedType;
      setCallType(normalizedType);
      setStatus("connecting");

      await registerUser();

      // Camera failure should fall back to microphone.
      const stream = await getLocalMedia(normalizedType);

      if (!stream || !stream.getAudioTracks().length) {
        throw new Error("Microphone stream is not available.");
      }

      const response = await emitEvent("join-group-call", {
        groupId: normalizeId(
          invitation.groupId || selectedGroupId
        ),
        callId: invitation.callId,
        userId,
      });

      if (response?.success === false) {
        throw new Error(
          response.message || "Unable to join group call."
        );
      }

      callIdRef.current = invitation.callId;

      setIncomingCall(null);
      incomingCallRef.current = null;

      setIsHost(false);
      setActive(true);
      setStatus("active");

      const existingParticipants = (
        response.participants || []
      )
        .map(normalizeId)
        .filter((id) => id && id !== userId);

      setParticipants([
        ...new Set([userId, ...existingParticipants]),
      ]);

      for (const peerId of existingParticipants) {
        await createOffer(peerId);
      }

      console.log("Group call accepted successfully.");
    } catch (err) {
      console.error("Accept group call error:", err);

      cleanup();

      setError(
        err.message || "Unable to accept group call."
      );
    }
  };


  const rejectCall = async () => {
    const invitation = incomingCallRef.current;
    if (!invitation) return;

    try {
      await emitEvent("reject-group-call", {
        groupId: normalizeId(invitation.groupId || selectedGroupId),
        callId: invitation.callId,
        userId,
      });
    } catch (err) {
      console.error("Reject call error:", err);
    }

    setIncomingCall(null);
    setStatus("idle");
  };

  const toggleMute = () => {
    const stream = localStreamRef.current;
    if (!stream) return;

    const nextMuted = !muted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setMuted(nextMuted);
  };

  const toggleCamera = () => {
    const stream = localStreamRef.current;
    if (!stream) {
      setError("camera not avilable")
      return;
    };
    const videoTracks = stream.getVideoTracks();
    if (!videoTracks.length) {
      setCameraOff(true);
      setError("no active camera track. check camera permission or devices availability")
      return;
    }
    const hasLiveVideo = videoTracks.some((track) => track.readyState === "live")
    if (!hasLiveVideo) {
      setCameraOff(true);
      setError("camera track has stopped. please rejoin the call.")
    }
    const nextCameraOff = !cameraOff;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = !nextCameraOff;
    });
    setCameraOff(nextCameraOff);
    setError("");
  };

  const leaveCall = async () => {
    if (!callIdRef.current) {
      cleanup();
      return;
    }

    try {
      await emitEvent("leave-group-call", {
        groupId: selectedGroupId,
        callId: callIdRef.current,
        userId,
      });
    } catch (err) {
      console.error("Leave call error:", err);
    } finally {

      cleanup();
    }

  };

  const endCall = async () => {
    if (!callIdRef.current) {
      cleanup();
      return;
    }

    if (!isHost) {
      await leaveCall();
      return;
    }

    try {
      await emitEvent("end-group-call", {
        groupId: selectedGroupId,
        callId: callIdRef.current,
        userId,
      });
    } catch (err) {
      console.error("End call error:", err);
    }

    cleanup();
  };

  useEffect(() => {
    if (!socket || !userId) return;

    const onIncoming = (data) => {
      if (callIdRef.current) return;
      const incomingGroupId = normalizeId(data?.groupId);
      if (
        selectedGroupId &&
        incomingGroupId &&
        incomingGroupId !== selectedGroupId
      ) {
        return;
      }

      const incomingType = data?.callType === "audio" ? "audio" : "video";
      setIncomingCall({ ...data, callType: incomingType });
      setCallType(incomingType);
      setStatus("incoming");
    };

    const onParticipantJoined = async (data) => {
      if (!callIdRef.current) return;
      if (String(data?.callId) !== String(callIdRef.current)) return;

      const peerId = normalizeId(data?.userId);
      if (!peerId || peerId === userId) return;

      setParticipants((prev) => [...new Set([...prev, peerId])]);
      await createOffer(peerId);
    };

    const onParticipantLeft = (data) => {
      if (!callIdRef.current) return;
      if (String(data?.callId) !== String(callIdRef.current)) return;

      const peerId = normalizeId(data?.userId);
      if (!peerId) return;

      closePeer(peerId);
      setParticipants((prev) => prev.filter((id) => id !== peerId));
    };

    const onSignal = (data) => {
      handleSignal(data);
    };

    const onCallEnded = (data) => {
      if (!callIdRef.current) return;
      if (String(data?.callId) !== String(callIdRef.current)) return;
      cleanup();
    };

    const onHostChanged = (data) => {
      if (!callIdRef.current) return;
      if (String(data?.callId) !== String(callIdRef.current)) return;
      setIsHost(normalizeId(data?.hostId) === userId);
    };

    const onInvitationEnded = (data) => {
      const activeInviteId = incomingCallRef.current?.callId;
      if (!activeInviteId) return;
      if (String(data?.callId) !== String(activeInviteId)) return;

      setIncomingCall(null);
      setStatus("idle");
    };

    socket.on("incoming-group-call", onIncoming);
    socket.on("group-call-participant-joined", onParticipantJoined);
    socket.on("group-call-participant-left", onParticipantLeft);
    socket.on("group-call-signal", onSignal);
    socket.on("group-call-ended", onCallEnded);
    socket.on("group-call-host-changed", onHostChanged);
    socket.on("group-call-invitation-ended", onInvitationEnded);

    return () => {
      socket.off("incoming-group-call", onIncoming);
      socket.off("group-call-participant-joined", onParticipantJoined);
      socket.off("group-call-participant-left", onParticipantLeft);
      socket.off("group-call-signal", onSignal);
      socket.off("group-call-ended", onCallEnded);
      socket.off("group-call-host-changed", onHostChanged);
      socket.off("group-call-invitation-ended", onInvitationEnded);
    };
  }, [
    socket,
    userId,
    selectedGroupId,
    createOffer,
    handleSignal,
    closePeer,
    cleanup,
  ]);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  if (!selectedGroupId) return null;

  return (
    <div className="p-2">
      {error && (
        <div className="mb-2 flex items-center justify-between rounded-lg bg-red-100 px-3 py-2 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="ml-3 font-bold"
          >
            ×
          </button>
        </div>
      )}

      {!active && !incomingCall && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => startCall("audio")}
            disabled={status === "connecting"}
            className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {status === "connecting" && callType === "audio"
              ? "Calling..."
              : "Voice Call"}
          </button>

          <button
            type="button"
            onClick={() => startCall("video")}
            disabled={status === "connecting"}
            className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {status === "connecting" && callType === "video"
              ? "Calling..."
              : "Video Call"}
          </button>
        </div>
      )}

      {incomingCall && !active && (
        <div className="my-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
          <h3 className="font-bold text-slate-900">
            Incoming Group{" "}
            {incomingCall.callType === "audio" ? "Voice" : "Video"} Call
          </h3>
          <p className="mt-1 text-sm text-slate-700">
            Group:{" "}
            <strong>{incomingCall.groupName || resolvedGroupName}</strong>
          </p>

          <div className="mt-3 flex gap-3">
            <button
              type="button"
              onClick={acceptCall}
              disabled={status === "connecting"}
              className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {status === "connecting" ? "Joining..." : "Accept"}
            </button>

            <button
              type="button"
              onClick={rejectCall}
              className="rounded-lg bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Reject
            </button>
          </div>
        </div>
      )}

      {active && (
        <div className="my-2 rounded-xl border border-slate-800 bg-slate-900 p-4 text-white">
          <div className="mb-3 flex items-center justify-between">
            {/* mute and unmute */}
            <button type="button" onClick={toggleMute} className={`rounded-full px-5 py-3 text-sm font-semibold text-white ${muted ? "bg-emerald-600 hover:bg-emerald-700" : "bg-slate-700 hover:bg-slate-600"}`}>
              {muted ? "unmute" : "mute"}
            </button>
          </div>

          {callType === "video" ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="relative overflow-hidden rounded-lg bg-slate-800">
                {cameraOff ? (
                  <div className="flex h-52 w-full flex-col items-center justify-center text-white ">
                    <div className="mb-2 text-4xl">📷</div>
                    <p className="text-sm">Camera unavailable </p>
                    <p className="text-xs text-slate-400">joined with microphone only</p>
                  </div>
                ) : (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-52 w-full object-cover"
                  />
                )}
                <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-xs">
                  You {cameraOff ? "(Camera off)" : ""}
                </span>
              </div>
              {/* sender and receiver call control */}
              {isHost ? (
                <button type=" button" onClick={endCall} className="rounded-full bg-res-600 px-6 py-3 text-sm font-bold text-white hover:bg-red-700">
                  {callType === "video" ? "End video call" : "End Voice call"}
                </button>
              ) : (
                <button type="button" onClick={leaveCall} className="rounded-full bg-res-600 px-6 py-3 text-sm font-bold text-white hover:bg-red-700">
                  {callType === "video" ? "leave video call" : "Leave voice call"}
                </button>
              )}

              {remoteStreams.map(({ userId: peerId, stream }) => (
                <RemoteMedia
                  key={peerId}
                  name={getMemberLabel(peerId)}
                  stream={stream}
                  isVideo={true}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="flex flex-col items-center justify-center rounded-lg bg-slate-800 p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-lg font-bold">
                  Y
                </div>
                <span className="mt-2 text-xs font-medium">
                  You {muted ? "(Muted)" : ""}
                </span>
              </div>

              {participants
                .filter((id) => id !== userId)
                .map((peerId) => {
                  const foundStream = remoteStreams.find(
                    (s) => s.userId === peerId
                  )?.stream;
                  return (
                    <RemoteMedia
                      key={peerId}
                      name={getMemberLabel(peerId)}
                      stream={foundStream}
                      isVideo={false}
                    />
                  );
                })}
            </div>
          )}

          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={toggleMute}
              className="rounded-full bg-slate-700 px-5 py-2 text-sm font-semibold hover:bg-slate-600"
            >
              {muted ? "Unmute" : "Mute"}
            </button>

            {callType === "video" && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                {/* YOUR CAMERA */}
                <div className="relative overflow-hidden rounded-xl bg-black">
                  {cameraOff ? (
                    <div className="flex h-64 items-center justify-center text-white">
                      Camera Off
                    </div>
                  ) : (
                    <video
                      ref={localVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="h-64 w-full object-cover"
                    />
                  )}

                  <span className="absolute bottom-3 left-3 rounded bg-black/70 px-3 py-1 text-white">
                    You
                  </span>
                </div>

                {/* OTHER MEMBERS' CAMERAS */}
                {remoteStreams.map(({ userId: peerId, stream }) => (
                  <RemoteMedia
                    key={peerId}
                    name={getMemberLabel(peerId)}
                    stream={stream}
                    isVideo={true}
                  />
                ))}

              </div>
            )}

            <button
              type="button"
              onClick={isHost ? endCall : leaveCall}
              className="rounded-full bg-rose-600 px-5 py-2 text-sm font-semibold hover:bg-rose-700"
            >
              {isHost ? "End for Everyone" : "Leave Call"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const RemoteMedia = ({ name, stream, isVideo }) => {
  const mediaRef = useRef(null);

  useEffect(() => {
    const element = mediaRef.current;

    if (!element || !stream) return;

    element.srcObject = stream;

    element.play().catch((error) => {
      console.error("Remote media play error:", error);
    });

    return () => {
      element.srcObject = null;
    };
  }, [stream]);

  if (isVideo) {
    return (
      <div className="relative overflow-hidden rounded-xl bg-black">
        {stream ? (
          <video
            ref={mediaRef}
            autoPlay
            playsInline
            className="h-64 w-full bg-black object-cover"
          />
        ) : (
          <div className="flex h-64 items-center justify-center text-white">
            Connecting camera...
          </div>
        )}

        <span className="absolute bottom-3 left-3 rounded bg-black/70 px-3 py-1 text-sm text-white">
          {name}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-xl bg-slate-800 p-4 text-white">
      <audio ref={mediaRef} autoPlay playsInline />

      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-xl font-bold">
        {String(name || "M")[0].toUpperCase()}
      </div>

      <span className="mt-2 text-sm">{name}</span>

      <span className="text-xs text-emerald-400">
        {stream ? "Connected" : "Connecting..."}
      </span>
    </div>
  );
};
export default GroupCall;