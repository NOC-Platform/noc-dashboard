// src/lib/api.js
import axios from 'axios';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const getToken = () => localStorage.getItem('token');

const client = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/';
    }
    return Promise.reject(err);
  }
);

// ─── TEAMS ───
export const teamsApi = {
  list: () => client.get('/teams/').then(r => r.data),
  create: (payload) => client.post('/teams/', payload).then(r => r.data),
  update: (id, payload) => client.put(`/teams/${id}`, payload).then(r => r.data),
  remove: (id) => client.delete(`/teams/${id}`).then(r => r.data),
  addMember: (teamId, technicianId) =>
    client.post(`/teams/${teamId}/members`, { technician_id: technicianId }).then(r => r.data),
  removeMember: (teamId, technicianId) =>
    client.delete(`/teams/${teamId}/members/${technicianId}`).then(r => r.data),
};

// ─── TICKETS ───
export const ticketsApi = {
  list: () => client.get('/tickets/').then(r => r.data),
  listTechnicians: () => client.get('/technicians/').then(r => r.data),
  assign: (ticketId, payload) => client.post(`/tickets/${ticketId}/assign`, payload).then(r => r.data),
  unassign: (ticketId) => client.post(`/tickets/${ticketId}/unassign`, {}).then(r => r.data),
  transition: (ticketId, payload) => client.post(`/tickets/${ticketId}/transition`, payload).then(r => r.data),
};

// ─── ANALYTICS ───
export const analyticsApi = {
  pendingTickets: () => client.get('/analytics/pending-tickets').then(r => r.data),
  teamPerformance: () => client.get('/analytics/team-performance').then(r => r.data),
  engineerPerformance: () => client.get('/analytics/engineer-performance').then(r => r.data),
};

export default client;