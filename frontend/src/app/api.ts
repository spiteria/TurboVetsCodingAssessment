import axios from 'axios';
import { TaskDTO, AuthResponse } from 'libs';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3333/api';

let token: string | null = null;
export function setToken(t: string | null) { token = t; }

function authHeaders() { return token ? { Authorization: `Bearer ${token}` } : {}; }

export async function login(email: string, password: string) {
  const res = await axios.post<AuthResponse>(`${API_BASE}/auth/login`, { email, password });
  setToken(res.data.token); return res.data;
}

export async function register(email: string, password: string) {
  const res = await axios.post<AuthResponse>(`${API_BASE}/auth/register`, { email, password });
  setToken(res.data.token); return res.data;
}

export async function listTasks() {
  const res = await axios.get<TaskDTO[]>(`${API_BASE}/tasks`, { headers: authHeaders() });
  return res.data;
}

export async function createTask(title: string, description?: string) {
  const res = await axios.post<TaskDTO>(`${API_BASE}/tasks`, { title, description }, { headers: authHeaders() });
  return res.data;
}

export async function updateTask(id: number, payload: Partial<Pick<TaskDTO,'title'|'description'|'status'>>) {
  const res = await axios.put<TaskDTO>(`${API_BASE}/tasks/${id}`, payload, { headers: authHeaders() });
  return res.data;
}

export async function deleteTask(id: number) {
  await axios.delete(`${API_BASE}/tasks/${id}`, { headers: authHeaders() });
}
