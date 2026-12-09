import http from './client';
import { LOGIN_FORMAT } from '../lib/config';

// POST /auth/register
export async function register({ username, email, password }) {
  const { data } = await http.post('/auth/register', { username, email, password });
  return data;
}

// POST /auth/login  ->  JWT
export async function login({ email, password }) {
  const res =
    LOGIN_FORMAT === 'form'
      ? await http.post('/auth/login', new URLSearchParams({ username: email, password }), {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        })
      : await http.post('/auth/login', { email, password });

  const token = res.data?.access_token ?? res.data?.token ?? res.data?.jwt;
  if (!token) throw new Error('The server did not return a sign-in token.');
  return token;
}

// GET /auth/me
export async function me() {
  const { data } = await http.get('/auth/me');
  return data;
}
