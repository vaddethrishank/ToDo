import axios from 'axios';

// 1. Create a custom Axios instance
const api = axios.create({
  // Point this directly to your Go backend URL 
  baseURL: import.meta.env.VITE_API_URL, 
});

// 2. Add the Request Interceptor (The Mailroom Clerk)
api.interceptors.request.use(
  (config) => {
    // Look for the VIP pass (token) in the browser's local storage
    const token = localStorage.getItem('token');

    // If the token exists, automatically staple it to the Authorization header
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;