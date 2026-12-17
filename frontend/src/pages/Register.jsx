import React, { useState } from "react";
import axios from "axios";
import API from "../services/api";

function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [phone,setPhone]=useState("")

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await API.post(
                "/users/register",
                {
                    name,email,password,phone
                }
            );

            console.log("Register Success:", response.data);

            alert("Registration successful!");

            setName("");
            setEmail("");
            setPassword("");
            setPhone("")
        } catch (err) {
            console.log(
                "Register Error:",
                err.response?.data || err.message
            );

            alert(
                err.response?.data?.message ||
                "Registration failed"
            );
        }
    };

    return (
        <div>
            <h2>Register</h2>

            <form onSubmit={handleSubmit}>
                <input  type="text"  placeholder="Enter Name"  value={name}  onChange={(e) => setName(e.target.value)}  required/>

                <input type="email" placeholder="Enter Email" value={email} onChange={(e) => setEmail(e.target.value)} required/>

                <input  type="password"  placeholder="Enter Password"  value={password}  onChange={(e) => setPassword(e.target.value)}  required/>
                <input type="tel" placeholder="enter mobile number" value={phone} onChange={(e)=>setPhone(e.target.value)}/>
                <button type="submit">
                    Register
                </button>
            </form>
        </div>
    );
}

export default Register;