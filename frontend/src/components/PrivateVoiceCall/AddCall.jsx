import React, { useMemo, useState, useEffect } from "react";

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

  const safeContacts = Array.isArray(contacts) ? contacts : [];

  const existingIds = useMemo(
    () => new Set(existingParticipantIds.map(String)),
    [existingParticipantIds]
  );

  useEffect(() => {
    if (isOpen) {
      setSearch("");
      setSelectedUsers([]);
    }
  }, [isOpen]);

  const filteredContacts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return safeContacts.filter((user) => {
      const userId = getUserId(user);
      const name = getUserName(user).toLowerCase();
      const email = String(user?.email || "").toLowerCase();

      return (
        userId &&
        !existingIds.has(userId) &&
        (name.includes(query) || email.includes(query))
      );
    });
  }, [safeContacts, search, existingIds]);

  const toggleUser = (userId) => {
    if (!userId) return;

    setSelectedUsers((previous) =>
      previous.includes(userId)
        ? previous.filter((id) => id !== userId)
        : [...previous, userId]
    );
  };

  const handleAdd = async () => {
    const validIds = [
      ...new Set(
        selectedUsers
          .map(String)
          .filter((id) => id && !existingIds.has(id))
      ),
    ];

    if (!validIds.length) {
      alert("Please select at least one user.");
      return;
    }

    try {
      await onAddParticipants(validIds);
    } catch (error) {
      console.error("Add participants error:", error);
      alert(error?.message || "Unable to invite participants.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Add people
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Invite people to join this call
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        <div className="p-5">
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search contacts..."
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
          />

          <div className="mt-4 max-h-64 space-y-2 overflow-y-auto">
            {filteredContacts.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No available contacts found.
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
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                      selected
                        ? "border-violet-500 bg-violet-50"
                        : "border-slate-100 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 font-semibold text-violet-700">
                      {name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {name}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        {user?.email || ""}
                      </p>
                    </div>

                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border text-xs ${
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

          <div className="mt-5 flex items-center justify-between">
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
                disabled={!selectedUsers.length || loading}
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