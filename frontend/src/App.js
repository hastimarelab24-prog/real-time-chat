
import React from "react";
import { Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Chat from "./chat/chat";
import { ChatThemeProvider } from "./context/ChatThemeContext";
import GroupPage from "./pages/group/GroupPage";
import Call from "./pages/call"
import AddCall from "./components/PrivateVoiceCall/AddCall";

function App() {

    return (
        <ChatThemeProvider>
            <>
                <Navbar />
                <Routes>
                    {/* <Route path="/" element={<Home />} /> */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/chat" element={<Chat />} />
                    {/* <Route path="/calls" element={<Call />} /> */}
                    <Route path="/chat/:chatId" element={<Chat />} />
                    <Route path="/groups" element={<GroupPage />} />
                    <Route path="/calladd" element={<AddCall/>}/>
                    {/* <Route path="/groups" element={<GroupPage />} /> */}
                </Routes>
            </>
        </ChatThemeProvider>
    );
}

export default App;