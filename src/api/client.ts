import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor to attach the token
api.interceptors.request.use((config) => {
  // const token = authStore.getAccessToken();
  config.headers.Authorization = `Bearer ${import.meta.env.VITE_API_TOKEN}`;
  return config;
});

// Interceptor for automatic refresh
// api.interceptors.response.use(
//   (res) => res,
//   async (error) => {
//     if (error.response?.status === 401) {
//       await authService.refreshToken();
//       return api.request(error.config);
//     }
//     return Promise.reject(error);
//   }
// );
