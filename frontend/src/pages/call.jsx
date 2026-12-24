
import React, { useEffect, useMemo, useState } from "react";
import { LuPhone, LuVideo, LuPhoneIncoming, LuPhoneOutgoing, LuUsers, LuRefreshCw } from "react-icons/lu";
import API from "../services/api";

const getCurrentUserId = () => {
  const directId =
    localStorage.getItem("userId") ||
    localStorage.getItem("currentUserId");

  if (directId) return directId;

  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    return user._id || user.id || user.userId || "";
  } catch {
    return "";
  }
};

const formatDuration = (seconds = 0) => {
  const total = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(total / 60);
  const remainingSeconds = total % 60;

  return `${minutes}m ${String(remainingSeconds).padStart(2, "0")}s`;
};

const formatDate = (date) => {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  return value.toLocaleString([], {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const Call = () => {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  const fetchCalls = async () => {
    const userId = getCurrentUserId();

    if (!userId) {
      setError("Please login to view call history.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await API.get(`/calls/${userId}`);

      setCalls(
        Array.isArray(response.data?.calls)
          ? response.data.calls
          : []
      );
    } catch (err) {
      console.error(
        "Fetch calls error:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message || "Unable to load call history."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalls();
  }, []);

  const filteredCalls = useMemo(() => {
    if (filter === "missed") {
      return calls.filter((call) => call.callStatus === "missed");
    }

    return calls;
  }, [calls, filter]);

  const getCallStatus = (call) => {
    switch (call.callStatus) {
      case "missed":
        return "Missed";
      case "rejected":
        return "Rejected";
      case "cancelled":
        return "Cancelled";
      case "completed":
        return "Completed";
      case "accepted":
        return "Accepted";
      case "ringing":
        return "Ringing";
      default:
        return "Call";
    }
  };

  const getDirectionIcon = (call) => {
    if (call.callScope === "group") {
      return <LuUsers />;
    }

    if (call.direction === "outgoing") {
      return <LuPhoneOutgoing />;
    }

    return <LuPhoneIncoming />;
  };

  return (
    <div className="calls-page">
      <div className="calls-header">
        <div>
          <h2>Calls</h2>
          <p>Your private and group call history</p>
        </div>

        <button
          type="button"
          className="calls-refresh"
          onClick={fetchCalls}
          disabled={loading}
          title="Refresh calls"
        >
          <LuRefreshCw />
        </button>
      </div>

      <div className="calls-filters">
        <button
          type="button"
          className={filter === "all" ? "selected" : ""}
          onClick={() => setFilter("all")}
        >
          All
        </button>

        <button
          type="button"
          className={filter === "missed" ? "selected" : ""}
          onClick={() => setFilter("missed")}
        >
          Missed
        </button>
      </div>

      {loading ? (
        <p className="calls-message">Loading calls...</p>
      ) : error ? (
        <p className="calls-error">{error}</p>
      ) : filteredCalls.length === 0 ? (
        <div className="calls-empty">
          <LuPhone size={42} />
          <h3>No calls yet</h3>
          <p>Your call history will appear here.</p>
        </div>
      ) : (
        <div className="calls-list">
          {filteredCalls.map((call) => {
            const id = call._id || call.callId;
            const isVideo = call.callType === "video";
            const isMissed = call.callStatus === "missed";

            return (
              <div className="call-item" key={id}>
                <div className="call-avatar">
                  {call.callScope === "group"
                    ? <LuUsers size={22} />
                    : (call.displayName || "U").charAt(0).toUpperCase()}
                </div>

                <div className="call-info">
                  <strong>{call.displayName || "Unknown"}</strong>

                  <div className={`call-subtitle ${isMissed ? "missed" : ""}`}>
                    <span>{getDirectionIcon(call)}</span>
                    <span>
                      {call.callScope === "group"
                        ? "Group call"
                        : call.direction === "outgoing"
                          ? "Outgoing"
                          : "Incoming"}
                    </span>
                    <span>·</span>
                    <span>{getCallStatus(call)}</span>
                  </div>

                  <small>
                    {formatDate(call.callStartedAt || call.createdAt)}
                    {call.callStatus === "completed" &&
                      ` · ${formatDuration(call.callDuration)}`}
                  </small>
                </div>

                <div className="call-type-icon" title={isVideo ? "Video call" : "Voice call"}>
                  {isVideo ? <LuVideo size={21} /> : <LuPhone size={20} />}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Call;
