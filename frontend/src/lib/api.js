import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

export const fetchProducts = async (params = {}) => {
  const { data } = await api.get("/products", { params });
  return data;
};

export const fetchProduct = async (slug) => {
  const { data } = await api.get(`/products/${slug}`);
  return data;
};

export const fetchCategories = async () => {
  const { data } = await api.get("/categories");
  return data;
};

export const subscribeNewsletter = async (email) => {
  const { data } = await api.post("/newsletter", { email });
  return data;
};

export const createCheckout = async (payload) => {
  const { data } = await api.post("/checkout/session", payload);
  return data;
};

export const getCheckoutStatus = async (sessionId) => {
  const { data } = await api.get(`/checkout/status/${sessionId}`);
  return data;
};

export const money = (n) => `$${Number(n).toFixed(2)}`;

export const getToken = () => localStorage.getItem("siw_admin_token");
const authHeaders = () => ({ Authorization: `Bearer ${getToken()}` });

export const adminLogin = async (email, password) => {
  const { data } = await api.post("/auth/login", { email, password });
  return data;
};

export const adminMe = async () => {
  const { data } = await api.get("/auth/me", { headers: authHeaders() });
  return data;
};

export const adminCreateProduct = async (payload) => {
  const { data } = await api.post("/admin/products", payload, { headers: authHeaders() });
  return data;
};

export const adminUpdateProduct = async (slug, payload) => {
  const { data } = await api.put(`/admin/products/${slug}`, payload, { headers: authHeaders() });
  return data;
};

export const adminDeleteProduct = async (slug) => {
  const { data } = await api.delete(`/admin/products/${slug}`, { headers: authHeaders() });
  return data;
};

export const adminUploadImage = async (file) => {
  const fd = new FormData();
  fd.append("file", file);
  const { data } = await api.post("/admin/upload", fd, { headers: { ...authHeaders(), "Content-Type": "multipart/form-data" } });
  return data;
};

export const getContent = async () => {
  const { data } = await api.get("/content");
  return data;
};

export const adminUpdateContent = async (payload) => {
  const { data } = await api.put("/admin/content", payload, { headers: authHeaders() });
  return data;
};
