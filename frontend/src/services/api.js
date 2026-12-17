// import axios from "axios";


// const API = axios.create({
//     // baseURL: "http://192.168.1.10:5000/api",
//     baseURL: "/api",
// });
// // API.interceptors.request.use((config) => {
// //     const token = localStorage.getItem("token");

// //     if (token) {
// //         config.headers.Authorization = `Bearer ${token}`;
// //     }

// //     return config;
// // });

// export default API;


import axios from "axios";

const API = axios.create({
    baseURL: "/api"
});

export default API;
