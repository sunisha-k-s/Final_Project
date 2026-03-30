import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000",
  headers: {
    "Content-Type": "application/json",
  },
});

const normalizeEmail = (value) => (value || "").trim().toLowerCase();

const postWithFallback = async (primaryPath, fallbackPath, payload) => {
  try {
    return await API.post(primaryPath, payload);
  } catch (err) {
    const status = err?.response?.status;
    if (status === 404 && fallbackPath) {
      return API.post(fallbackPath, payload);
    }
    throw err;
  }
};

// REGISTER
export const registerUser = async (data) => {
  try {
    const payload = {
      ...data,
      email: normalizeEmail(data?.email),
    };
    const res = await postWithFallback("/auth/register", "/register", payload);
    return res.data;
  } catch (err) {
    throw err.response?.data || { detail: "Registration failed" };
  }
};

// LOGIN
export const loginUser = async (data) => {
  try {
    const payload = {
      ...data,
      email: normalizeEmail(data?.email),
    };
    const res = await postWithFallback("/auth/login", "/login", payload);

    // Save token locally (important)
    localStorage.setItem("token", res.data.access_token);
    localStorage.setItem("user", JSON.stringify(res.data.user));

    return res.data;
  } catch (err) {
    throw err.response?.data || { detail: "Login failed" };
  }
};

export default API;
