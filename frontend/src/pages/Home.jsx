
import React, { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import { Link } from "react-router-dom";
import {
  MessageCircle,
  Search,
  Users,
  Mail,
  Phone,
  RefreshCw,
  UserRound,
} from "lucide-react";

function Home() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const currentUserId = localStorage.getItem("userId") || "";

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/users");
      console.log("API RESPONSE:", response.data);

      const allUsers = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.users)
        ? response.data.users
        : [];

      const otherUsers = allUsers.filter((user) => {
        const id = user._id || user.id;
        return String(id) !== String(currentUserId);
      });

      setUsers(otherUsers);
    } catch (err) {
      console.error(
        "FETCH USERS ERROR:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load users"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [currentUserId]);

  const filteredUsers = useMemo(() => {
    const value = search.toLowerCase().trim();

    return users.filter((user) =>
      `${user.name || ""} ${user.username || ""} ${user.email || ""}`
        .toLowerCase()
        .includes(value)
    );
  }, [users, search]);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">

      {/* Header */}
      <div className="mx-auto max-w-7xl">

     

        {/* Search and Count */}
        <div className="mb-7 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">

          <div className="relative w-full sm:max-w-md">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Users size={22} />
            </div>

            <div>
              <p className="text-xl font-bold text-slate-900">
                {users.length}
              </p>
              <p className="text-xs text-slate-500">
                Available users
              </p>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex min-h-64 flex-col items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
            <p className="mt-4 text-sm text-slate-500">
              Loading users...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
            <p className="font-semibold text-red-600">
              Unable to load users
            </p>

            <p className="mt-2 text-sm text-slate-500">{error}</p>

            <button
              onClick={fetchUsers}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <RefreshCw size={16} />
              Retry
            </button>
          </div>
        )}

        {/* Login message */}
        {!loading && !error && !currentUserId && (
          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-8 text-center">
            <UserRound className="mx-auto text-blue-600" size={35} />
            <h2 className="mt-3 text-lg font-bold text-slate-800">
              Please login first
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Login to discover users and start chatting.
            </p>
          </div>
        )}

        {/* User Cards */}
        {!loading && !error && currentUserId && (
          <>
            {filteredUsers.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                <Users className="mx-auto text-slate-300" size={40} />
                <h3 className="mt-4 font-semibold text-slate-700">
                  {users.length === 0
                    ? "No other users found"
                    : "No matching users"}
                </h3>
                <p className="mt-2 text-sm text-slate-400">
                  Try searching with another name or email.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

                {filteredUsers.map((user) => {
                  const userId = user._id || user.id;
                  const name = user.name || user.username || "Unknown User";

                  return (
                    <div
                      key={userId}
                      className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                    >
                      {/* Avatar */}
                      <div className="flex items-center justify-between">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-xl font-bold text-white shadow-md shadow-blue-100">
                          {name.charAt(0).toUpperCase()}
                        </div>

                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-600">
                          Registered
                        </span>
                      </div>

                      {/* User Details */}
                      <div className="mt-5">
                        <h3 className="truncate text-lg font-bold text-slate-800">
                          {name}
                        </h3>

                        <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                          <Mail size={16} className="shrink-0 text-blue-500" />
                          <span className="truncate">
                            {user.email || "No email available"}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                          <Phone size={16} className="shrink-0 text-blue-500" />
                          <span>
                            {user.phone || "No phone available"}
                          </span>
                        </div>
                      </div>

                      {/* Chat Button */}
                      <Link
                        to={`/chat/${userId}`}
                        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                      >
                        <MessageCircle size={17} />
                        Chat Now
                      </Link>
                    </div>
                  );
                })}

              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Home;
