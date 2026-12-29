socket.on("accept-group-call-invite", (data = {}, ack) => {
    const userId = String(socket.userId || "");
    const callId = String(data.callId || "");
    const call = activeCalls.get(callId);

    if (
        !call ||
        !call.invitedParticipants?.has(userId) ||
        call.participants.has(userId)
    ) {
        return ack?.({
            success: false,
            message: "Invitation is no longer valid."
        });
    }

    call.invitedParticipants.delete(userId);
    call.participants.add(userId);

    const participant = {
        userId,
        name: data.name || "Participant"
    };

    for (const existingUserId of call.participants) {
        if (existingUserId === userId) continue;

        io.to(existingUserId).emit("group-call-participant-joined", {
            callId,
            participant
        });
    }

    ack?.({
        success: true,
        callId,
        participants: [...call.participants]
    });
});


socket.on("reject-group-call-invite", (data = {}, ack) => {
    const userId = String(socket.userId || "");
    const callId = String(data.callId || "");
    const call = activeCalls.get(callId);

    if (!call || !call.invitedParticipants?.has(userId)) {
        return ack?.({
            success: false,
            message: "Invitation not found."
        });
    }

    call.invitedParticipants.delete(userId);
    call.rejectedParticipants.add(userId);

    for (const existingUserId of call.participants) {
        io.to(existingUserId).emit("group-call-participant-rejected", {
            callId,
            userId
        });
    }

    ack?.({ success: true });
});








// MULTIPARTY WEBRTC OFFER
socket.on("group-call-webrtc-offer", (data = {}) => {
    const from = String(socket.userId || "");
    const to = String(data.to || "");
    const callId = String(data.callId || "");
    const call = activeCalls.get(callId);

    if (
        !call ||
        !call.participants.has(from) ||
        !call.participants.has(to) ||
        !data.offer
    ) return;

    io.to(to).emit("group-call-webrtc-offer", {
        from,
        to,
        callId,
        offer: data.offer
    });
});


// MULTIPARTY WEBRTC ANSWER
socket.on("group-call-webrtc-answer", (data = {}) => {
    const from = String(socket.userId || "");
    const to = String(data.to || "");
    const callId = String(data.callId || "");
    const call = activeCalls.get(callId);

    if (
        !call ||
        !call.participants.has(from) ||
        !call.participants.has(to) ||
        !data.answer
    ) return;

    io.to(to).emit("group-call-webrtc-answer", {
        from,
        to,
        callId,
        answer: data.answer
    });
});


// MULTIPARTY ICE CANDIDATE
socket.on("group-call-webrtc-ice", (data = {}) => {
    const from = String(socket.userId || "");
    const to = String(data.to || "");
    const callId = String(data.callId || "");
    const call = activeCalls.get(callId);

    if (
        !call ||
        !call.participants.has(from) ||
        !call.participants.has(to) ||
        !data.candidate
    ) return;

    io.to(to).emit("group-call-webrtc-ice", {
        from,
        to,
        callId,
        candidate: data.candidate
    });
});