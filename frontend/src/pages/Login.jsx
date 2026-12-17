import React, { useState } from "react";
import axios from "axios";
import { Navigate, useNavigate } from "react-router-dom";
import API from "../services/api";
import socket from "../services/socket";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const navigate = useNavigate("")

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await API.post(
                "/users/login",
                {
                    email,
                    password
                }
            );
            console.log("login response",response.data);
            
            if(response.data.success && response.data.user?.id){
                // save mongoDb user Id
                localStorage.setItem("userId",response.data.user.id);
                // save username
                localStorage.setItem("username",response.data.user.name);
                // save token only if backend provided one 
                if(response.data.token){
                   localStorage.setItem("token",response.data.token || "");
               }
               alert("login successfully")
                // navigate to home
                navigate("/")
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

                <button type="submit">
                    Login
                </button>
            </form>
        </div>
    );
}

export default Login;