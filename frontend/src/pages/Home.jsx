
// import React, { useEffect, useState } from "react";
// import API from "../services/api";
// import { Link } from "react-router-dom";
// function Home() {
//     const [users, setUsers] = useState([]);
//     const [loading, setLoading] = useState(true);
//     const [error, setError] = useState("");
//     const currentUserId = localStorage.getItem("userId") || "";

//     useEffect(() => {
//         const fetchUsers = async () => {
//             try {
//                 setLoading(true)
//                 if(!currentUserId){setUsers([]);return;}
//                 const response = await API.get("/users");
//                 const currentUserId = localStorage.getItem("userId") || "";
//                 const allUsers = response.data.users|| []
//                const otherUsers =users.filter((user)=>{
//                 const id =user._id || user.id
//                return String(id) !== String(currentUserId)})
//                 // setUsers(response.data.users || []);
//                 setUsers(otherUsers)
//             } catch (err) {
//                 setError("Unable to load users");
//                 console.error(err);
//                 console.log("fetch users error",err.response?.data || err.message);
                
//             } finally {
//                 setLoading(false);
//             }
//         };

//         fetchUsers();
//     }, [currentUserId]);

//     if (loading) return <h2>Loading...</h2>;
//     if (error) return <h2>{error}</h2>;

//     // const otherUsers =users.filter(user =>String(user._id) !== String(currentUserId))
//     return (
//         <div>
//             <h1>Real-Time Chat App</h1>
// {/* 
//             {users.map((user) => (
//                 <div key={user._id}>
//                     <h3>{user.name}</h3>
//                     <p>{user.email}</p>
//                 </div>
//             ))} */}
//             {!currentUserId && (
//                 <p>please login to start chatting</p>
//             )}
//             {currentUserId && users.length === 0 && (
//                 <p>No other users found.</p>
//             )}
//             {users.map((user)=>(
//                 <div key={user._id || user.id}>
//                     <h3>{user.name}</h3>
//                     <p>{user.email}</p>
//                     <p>{user.phone}</p>
//                     {currentUserId && (
//                         <Link to={`/chat/${user._id || user.id}`}>Chat now</Link>
//                     )}
//                 </div>
//             ))}
//         </div>
//     );
// }

// export default Home;



import React, { useEffect, useState } from "react";
import API from "../services/api";
import { Link } from "react-router-dom";

function Home() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const currentUserId = localStorage.getItem("userId") || "";

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const response = await API.get("/users");

                console.log("FULL API RESPONSE:", response.data);
                console.log("USERS ARRAY:", response.data.users);
                console.log("CURRENT USER ID:", currentUserId);

                const allUsers = response.data.users || [];

                setUsers(allUsers);

            } catch (err) {
                console.error("API ERROR:", err.response?.data || err.message);
                setError(err.response?.data?.message || err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchUsers();
    }, [currentUserId]);

    if (loading) return <h2>Loading...</h2>;
    if (error) return <h2>{error}</h2>;

    return (
        <div>
            <h1>Real-Time Chat App</h1>

            <p>Logged in ID: {currentUserId || "Not logged in"}</p>

            <h2>Total Users: {users.length}</h2>

            {users.length === 0 ? (
                <p>Backend API returned no users.</p>
            ) : (
                users.map((user) => {
                    const userId = user._id || user.id;

                    return (
                        <div key={userId}>
                            <h3>{user.name}</h3>
                            <p>{user.email}</p>
                            <p>User ID: {userId}</p>

                            {String(userId) !== String(currentUserId) && (
                                <Link to={`/chat/${userId}`}>
                                    Chat Now
                                </Link>
                            )}
                        </div>
                    );
                })
            )}
        </div>
    );
}

export default Home;