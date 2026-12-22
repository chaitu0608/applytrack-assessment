import axios from 'axios';

export const TOKEN_KEY = 'applytrack_token';

// One configured axios instance for the whole app.
const client = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api`,
  timeout: 15000,
});

// Attach the JWT to every request.
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server says our session is invalid, drop the token and go to login.
client.interceptors.response.use(
  (res) => res,
  (err) => {
    const onAuthPage = ['/login', '/register'].includes(window.location.pathname);
    if (err.response?.status === 401 && localStorage.getItem(TOKEN_KEY) && !onAuthPage) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.assign('/login');
    }
    return Promise.reject(err);
  }
);

// Turns any axios error into a readable message (and field errors, if present).
export function parseError(err) {
  if (!err.response) {
    return { message: 'Cannot reach the server. Check your connection and try again.', fields: {} };
  }
  const { message = 'Something went wrong', details = [] } = err.response.data?.error || {};
  const fields = Object.fromEntries(details.filter((d) => d.field).map((d) => [d.field, d.message]));
  return { message, fields };
}

export default client;
