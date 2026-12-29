import 'dotenv/config';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Project } from '../src/models/Project.js';

function getCookieHeader(response) {
  const raw = response.headers.getSetCookie?.() || [];
  if (raw.length > 0) {
    return raw.map((c) => c.split(';')[0]).join('; ');
  }
  const single = response.headers.get('set-cookie');
  return single ? single.split(';')[0] : '';
}

describe('auth & protected routes', () => {
  let server;
  let baseUrl;
  const runId = crypto.randomUUID().slice(0, 8);
  const emailA = `usera-${runId}@example.com`;
  const emailB = `userb-${runId}@example.com`;
  const password = 'strongpassword123';
  let cookieA = '';
  let cookieB = '';
  let projectIdA = '';

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  afterAll(async () => {
    const users = await User.find({ email: { $in: [emailA, emailB] } }).lean();
    const userIds = users.map((u) => u._id);
    if (userIds.length > 0) {
      await Project.deleteMany({ ownerId: { $in: userIds } });
      await User.deleteMany({ _id: { $in: userIds } });
    }
    await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
    }
  });

  it('rejects registration with password shorter than 8 characters', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Short Pass',
        email: `short-${runId}@example.com`,
        password: '1234567',
      }),
    });

    expect(res.status).toBe(400);
  });

  it('registers user A, sets httpOnly cookie, and does not return passwordHash', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'User A',
        email: emailA.toUpperCase(),
        password,
      }),
    });

    expect(res.status).toBe(201);
    const setCookie = res.headers.get('set-cookie') || '';
    expect(setCookie.toLowerCase()).toContain('httponly');
    expect(setCookie.toLowerCase()).toContain('samesite=lax');

    cookieA = getCookieHeader(res);
    const body = await res.json();
    expect(body.user.email).toBe(emailA);
    expect(body.user.password).toBeUndefined();
    expect(body.user.passwordHash).toBeUndefined();
  });

  it('rejects duplicate email registration', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate',
        email: emailA,
        password,
      }),
    });

    expect(res.status).toBe(409);
  });

  it('returns the same generic message for wrong password and unknown email', async () => {
    const wrongPassRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailA, password: 'wrongpassword' }),
    });
    const unknownEmailRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `nobody-${runId}@example.com`, password }),
    });

    expect(wrongPassRes.status).toBe(401);
    expect(unknownEmailRes.status).toBe(401);

    const wrongBody = await wrongPassRes.json();
    const unknownBody = await unknownEmailRes.json();
    expect(wrongBody.error).toBe('Invalid email or password.');
    expect(unknownBody.error).toBe(wrongBody.error);
  });

  it('logs in user A and protects /api/auth/me', async () => {
    const unauth = await fetch(`${baseUrl}/api/auth/me`);
    expect(unauth.status).toBe(401);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailA, password }),
    });

    expect(loginRes.status).toBe(200);
    cookieA = getCookieHeader(loginRes);

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: cookieA },
    });
    expect(meRes.status).toBe(200);
    const meBody = await meRes.json();
    expect(meBody.user.email).toBe(emailA);
    expect(meBody.user.passwordHash).toBeUndefined();
  });

  it('protects /api/projects and returns 404 for another user', async () => {
    const unauth = await fetch(`${baseUrl}/api/projects`);
    expect(unauth.status).toBe(401);

    const createRes = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        title: 'User A Brief',
        originalText: 'Need a burger website.',
        points: [],
        brief: {},
      }),
    });
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    projectIdA = created.project.id;

    // Register user B
    const regB = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'User B', email: emailB, password }),
    });
    expect(regB.status).toBe(201);
    cookieB = getCookieHeader(regB);

    const getB = await fetch(`${baseUrl}/api/projects/${projectIdA}`, {
      headers: { Cookie: cookieB },
    });
    expect(getB.status).toBe(404);

    const patchB = await fetch(`${baseUrl}/api/projects/${projectIdA}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({ title: 'Taken' }),
    });
    expect(patchB.status).toBe(404);

    const delB = await fetch(`${baseUrl}/api/projects/${projectIdA}`, {
      method: 'DELETE',
      headers: { Cookie: cookieB },
    });
    expect(delB.status).toBe(404);
  });

  it('blocks state-changing auth request from an unknown Origin', async () => {
    const res = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Origin: 'https://evil.example' },
    });
    expect(res.status).toBe(403);
  });

  it('logs out cleanly by clearing the auth cookie', async () => {
    const res = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookieA },
    });
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie') || '';
    expect(setCookie.toLowerCase()).toContain('briefready_token=');
  });
});
