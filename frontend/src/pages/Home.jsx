
import React, { useEffect, useState } from "react";
import API from "../services/api";
import { Link } from "react-router-dom";

function Home() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const currentUserId = localStorage.getItem("userId") || "";

    useEffect(() => {
        let isMounted = true;

        const fetchUsers = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await API.get("/users");
                 console.log("API RESPONSE:", response.data);

                // Support both array and object responses
                const allUsers = Array.isArray(response.data)
                    ? response.data
                    : response.data.users || [];

                // Exclude logged-in user
                const otherUsers = allUsers.filter((user) => {
                    const id = user._id || user.id;

                    return String(id) !== String(currentUserId);
                });

                if (isMounted) {
                    setUsers(otherUsers);
                }

            } catch (err) {
                console.error(
                    "FETCH USERS ERROR:",
                    err.response?.data || err.message
                );

                if (isMounted) {
                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        "Unable to load users"
                    );
                }

            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchUsers();

        return () => {
            isMounted = false;
        };

    }, [currentUserId]);

    if (loading) {
        return <h2>Loading users...</h2>;
    }

    if (error) {
        return (
            <div>
                <h2>Unable to load users</h2>
                <p>{error}</p>
                <button onClick={() => window.location.reload()}>
                    Retry
                </button>
            </div>
        );
    }

    return (
        <div>
            <h1>Real-Time Chat App</h1>

            <p>
                Logged in ID: {currentUserId || "Not logged in"}
            </p>

            <h2>Total Other Users: {users.length}</h2>

            {!currentUserId && (
                <p>Please login to start chatting.</p>
            )}

            {currentUserId && users.length === 0 && (
                <p>No other users found.</p>
            )}

            {users.map((user) => {
                const userId = user._id || user.id;

                return (
                    <div key={userId}>
                        <h3>{user.name || user.username}</h3>
                        <p>{user.email}</p>
                        <p>{user.phone}</p>

                        <Link to={`/chat/${userId}`}>
                            Chat Now
                        </Link>
                    </div>
                );
            })}
        </div>
    );
}

export default Home;
