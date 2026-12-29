
import React, { useMemo, useState, useEffect } from "react";
import API from "../../services/api";

const getUserId = (user) =>
  String(user?._id || user?.id || user?.userId || "");

const getUserName = (user) =>
  user?.fullName || user?.username || user?.name || "User";

const AddCall = ({
  isOpen,
  onClose,
  contacts = [],
  existingParticipantIds = [],
  onAddParticipants,
  loading = false,
}) => {
  const [search, setSearch] = useState("");
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [userLoading, setUserLoading] = useState(false);
  const [fetchError, setFetchError] = useState("");

  const currentUserId =
    localStorage.getItem("userId") ||
    localStorage.getItem("currentUserId") ||
    "";

  // Fetch all registered users when modal opens
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;

    const fetchAllUsers = async () => {
      try {
        setUserLoading(true);
        setFetchError("");

        const response = await API.get("/users");

        const users = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.users)
          ? response.data.users
          : [];

        if (isMounted) {
          setAllUsers(users);
          console.log("ALL REGISTERED USERS:", users);
        }
      } catch (error) {
        console.error(
          "FETCH ADD PEOPLE USERS ERROR:",
          error.response?.data || error.message
        );

        if (isMounted) {
          setAllUsers([]);
          setFetchError(
            error.response?.data?.message ||
            "Unable to load registered users."
          );
        }
      } finally {
        if (isMounted) {
          setUserLoading(false);
        }
      }
    };

    fetchAllUsers();

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Reset modal selection when opened
  useEffect(() => {
    if (isOpen) {
      setSearch("");
      setSelectedUsers([]);
    }
  }, [isOpen]);

  // Existing participant IDs
  const existingIds = useMemo(() => {
    return new Set(
      (Array.isArray(existingParticipantIds)
        ? existingParticipantIds
        : []
      )
        .map((item) =>
          typeof item === "object" ? getUserId(item) : String(item)
        )
        .filter(Boolean)
    );
  }, [existingParticipantIds]);

  // Exclude current user and existing call participants
  const safeContacts = useMemo(() => {
    return allUsers.filter((user) => {
      const id = getUserId(user);

      return (
        id &&
        id !== String(currentUserId) &&
        !existingIds.has(id)
      );
    });
  }, [allUsers, currentUserId, existingIds]);

  // Search users
  const filteredContacts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return safeContacts.filter((user) => {
      const name = getUserName(user).toLowerCase();
      const email = String(user?.email || "").toLowerCase();

      return name.includes(query) || email.includes(query);
    });
  }, [safeContacts, search]);

  // Select / deselect users
  const toggleUser = (userId) => {
    if (!userId) return;

    setSelectedUsers((previous) =>
      previous.includes(userId)
        ? previous.filter((id) => id !== userId)
        : [...previous, userId]
    );
  };

  // Invite selected users
  const handleAdd = async () => {
    const validIds = [
      ...new Set(
        selectedUsers.filter(
          (id) => id && id !== String(currentUserId) && !existingIds.has(id)
        )
      ),
    ];

    if (!validIds.length) {
      alert("Please select at least one user.");
      return;
    }

    if (typeof onAddParticipants !== "function") {
      alert("Add participants function is not available.");
      return;
    }

    try {
      await onAddParticipants(validIds);
    } catch (error) {
      console.error("ADD PARTICIPANTS ERROR:", error);
      alert(error?.message || "Unable to invite participants.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4">

      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Add people
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Invite registered users to join this call
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-5">

          {/* Search */}
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search users by name or email..."
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
          />

          {/* Users List */}
          <div className="mt-4 max-h-64 space-y-2 overflow-y-auto">

            {userLoading ? (
              <p className="py-8 text-center text-sm text-slate-400">
                Loading registered users...
              </p>
            ) : fetchError ? (
              <p className="py-8 text-center text-sm text-red-500">
                {fetchError}
              </p>
            ) : filteredContacts.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No available users found.
              </p>
            ) : (
              filteredContacts.map((user) => {
                const userId = getUserId(user);
                const name = getUserName(user);
                const selected = selectedUsers.includes(userId);

                return (
                  <button
                    key={userId}
                    type="button"
                    onClick={() => toggleUser(userId)}
                    disabled={loading}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                      selected
                        ? "border-violet-500 bg-violet-50"
                        : "border-slate-100 hover:bg-slate-50"
                    }`}
                  >
                    {/* Avatar */}
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 font-semibold text-violet-700">
                      {name.charAt(0).toUpperCase()}
                    </div>

                    {/* User Details */}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {name}
                      </p>

                      <p className="truncate text-xs text-slate-400">
                        {user?.email || "No email"}
                      </p>
                    </div>

                    {/* Checkbox */}
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                        selected
                          ? "border-violet-600 bg-violet-600 text-white"
                          : "border-slate-300"
                      }`}
                    >
                      {selected ? "✓" : ""}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="mt-5 flex items-center justify-between gap-2">

            <span className="text-xs text-slate-500">
              {selectedUsers.length} selected
            </span>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="rounded-xl border px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  !selectedUsers.length ||
                  loading ||
                  userLoading
                }
                onClick={handleAdd}
                className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Sending..." : "Add to call"}
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default AddCall;
