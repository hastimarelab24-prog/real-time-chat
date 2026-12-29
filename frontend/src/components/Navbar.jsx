
import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MessageCircle, UserPlus, Home, LogIn, Menu, X } from "lucide-react";
function Navbar() {
    const [menuOpen, setMenuOpen] = useState(false);
    const location = useLocation();
    const navLinks = [
        { name: "Home", path: "/", icon: Home },
        { name: "Register", path: "/register", icon: UserPlus },
        { name: "Login", path: "/login", icon: LogIn },
    ]
    const isActive = (path) => location.pathname === path;
    return (
        <nav className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/90 shadow-sm backdrop-blur-lg ">
            <div className="mx-auto flex h-16  items-center justify-between  sm:px-6 lg:px-8">
                {/* logo */}
                <Link to="/" className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 text-white shadow-lg shadow-violet-200 to-indigo-600 ">
                        <MessageCircle size={24} />
                    </div>
                    <div >
                        <h2 className="text-xl font-extrabold tracking-tight text-slate-800">Real-Time
                            <span className="text-violet-700">Chat  </span>
                        </h2>
                    </div>
                </Link>

                {/* desktop navigation */}
                <div className="hidden items-center gap-2 md:flex">
                    {navLinks.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link key={item.name} to={item.path}
                                className={`   flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-20 ${isActive(item.path)
                                    ? "bg-violet-100 text-violet-700" : "text-slate-600 hover:bg-slate-100 hover:text-violet-700"
                                    }`}>
                                <Icon />
                                {/* {item.name} */}
                            </Link>
                        )
                    })}
                    <Link to="/register"
                     className="ml-3 rounded-xl bg-gradient-to-r from-violet-600 to-violet-900 px-5 py-2.5  text-sm font-semibold text-white shadow-md shadow-violet-200 transition hover:-translate-y-0.5 hover:shadow-lg">
                    Get Started</Link>
                </div>
                    {/* menu menu button */}
                    <button type="button" onClick={()=>setMenuOpen(!menuOpen)}
                        aria-expanded={menuOpen} aria-label="Toggle navigation menu" 
                        className="rounded-xl p-2 text-slate-700 transition hover:bg-slate-100 md:hidden">
                        {menuOpen ? <X size={24}/> :<Menu size={24}/>}
                    </button>
            </div>
            {/* mobile navigate */}
                    {menuOpen && (
                        <div className="border-t border-slate-100 bg-white px-4 py-4 shadow-lg md:hidden">
                            <div className="mx-auto flex max-w-7xl flex-col gap-2">
                                {navLinks.map((item)=>{
                                    const Icon = item.icon;
                                    return (
                                        <Link key={item.path} to={item.path} onClick={()=>setMenuOpen(false)}
                                        className={`flex items-center gap-3 rounded-xl px-4 text-sm font-semibold transition ${isActive(item.path)
                                            ? "bg-violet-100 text-violet-700" :"text-slate-600 hover:bg-slate-100"
                                        }`}>
                                        <Icon/>
                                        {item.name}
                                        </Link>
                                    )
                                })}
                                <Link to="register" onClick={()=>setMenuOpen(false)}
                                className="mt-2 rounded-xl bg-violet-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-violet-700">
                                    Get started
                                </Link>
                            </div>
                        </div>
                    )}
        </nav>
    );
}

export default Navbar;