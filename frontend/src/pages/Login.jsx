import React, { useState } from "react";
import axios from "axios";
import { Navigate, useNavigate } from "react-router-dom";
import API from "../services/api";
import socket from "../services/socket";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading,setLoading] = useState(false)
    const navigate = useNavigate("")

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setLoading(true)
            const response = await API.post(
                "/users/login",
                {
                    email,
                    password
                }
            );
            console.log("login response",response.data);
            const user = response.data.user;
            const userId = user?.id || user?._id;
            
            if(response.data.success && userId){
                // save mongoDb user Id
                localStorage.setItem("userId",String(userId));
                // save username
                localStorage.setItem("username",user.name || user.fullName || "User");
                // save token only if backend provided one 
                if(response.data.token){
                   localStorage.setItem("token",response.data.token );
               }
               alert("login successfully")
                // navigate to home
                navigate("/chat",{replace:true})
            }else{
                alert(response.data?.message || "Invalid login response")
            }
            console.log("Login Success:", response.data);
        } catch (err) {
            console.log(
                "Login Error:",
                err.response?.data || err.message
            );

            alert(
                err.response?.data?.message ||
                "Login failed"
            );
        }finally{
            setLoading(false)
        }
    };

    return (
        <div className="container">
            <h1>Login</h1>

            <form onSubmit={handleSubmit}>
                <input
                    type="email"
                    placeholder="Enter email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />

                <input
                    type="password"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />

                <button type="submit" disabled={loading}>
                    {loading ? "Logging in...":"Login"}
                </button>
            </form>
        </div>
    );
}

export default Login;