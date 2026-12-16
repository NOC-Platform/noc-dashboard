import axios from 'axios';

const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

const authConfig = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
  timeout: 30000,
});

/**
 * Parse a "team:<uuid>" or "tech:<uuid>" value coming from the assignment UI.
 * Falls back to technician when there's no prefix.
 */
export function parseAssignValue(value) {
  if (!value) return { kind: null, id: null };
  const sep = value.indexOf(':');
  if (sep === -1) return { kind: 'tech', id: value };
  const kind = value.slice(0, sep);
  const id = value.slice(sep + 1);
  return { kind: kind === 'team' ? 'team' : 'tech', id };
}

/**
 * Assign a ticket to an engineer or a team. Routes to the correct endpoint
 * because the backend exposes /assign (technician) and /assign-team separately.
 */
export async function assignTicket(ticketId, value) {
  const { kind, id } = parseAssignValue(value);
  if (!id) throw new Error('No assignee selected');

  if (kind === 'team') {
    return axios.post(
      `${API_URL}/tickets/${ticketId}/assign-team`,
      { team_id: id },
      authConfig()
    );
  }

  return axios.post(
    `${API_URL}/tickets/${ticketId}/assign`,
    { technician_id: id },
    authConfig()
  );
}