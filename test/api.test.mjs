import assert from "node:assert/strict";
import "dotenv/config";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import jwt from "jsonwebtoken";
import { after, before, test } from "node:test";

process.env.JWT_ACCESS_SECRET ??= randomBytes(48).toString("base64url");
process.env.JWT_REFRESH_SECRET ??= randomBytes(48).toString("base64url");

const { default: app } = await import("../dist/app.js");
const { prisma } = await import("../dist/db/prisma.js");
const adminEmail = `admin-${randomUUID()}@example.test`;
const adminPassword = randomBytes(24).toString("hex");
const userEmail = `user-${randomUUID()}@example.test`;
const userPassword = randomBytes(24).toString("hex");
const accessSecret = process.env.JWT_ACCESS_SECRET;
let server;
let baseUrl;

before(async () => {
  execFileSync(process.execPath, ["dist/scripts/create-admin.js"], {
    env: { ...process.env, INITIAL_ADMIN_EMAIL: adminEmail, INITIAL_ADMIN_PASSWORD: adminPassword },
    stdio: "ignore",
  });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  await prisma.user.deleteMany({ where: { email: { in: [adminEmail, userEmail] } } });
  await prisma.$disconnect();
});

async function request(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);
  if (options.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  return fetch(`${baseUrl}${path}`, { ...options, headers });
}

const json = (value) => JSON.stringify(value);

test("authentication, token lifecycle, role permissions, and Book CRUD", async () => {
  const health = await request("/health");
  assert.equal(health.status, 200);

  const unauthenticated = [
    ["GET", "/api/books"],
    ["GET", `/api/books/${randomUUID()}`],
    ["POST", "/api/books"],
    ["PATCH", `/api/books/${randomUUID()}`],
    ["DELETE", `/api/books/${randomUUID()}`],
  ];
  for (const [method, path] of unauthenticated) {
    assert.equal((await request(path, { method })).status, 401, `guest ${method} ${path}`);
  }

  const attemptedAdminRegistration = await request("/api/auth/register", {
    method: "POST", body: json({ email: userEmail, password: userPassword, role: "ADMIN" }),
  });
  assert.equal(attemptedAdminRegistration.status, 400);

  const registeredResponse = await request("/api/auth/register", {
    method: "POST", body: json({ email: userEmail, password: userPassword }),
  });
  assert.equal(registeredResponse.status, 201);
  const registered = await registeredResponse.json();
  assert.equal(registered.user.role, "USER");
  assert.equal("passwordHash" in registered.user, false);
  assert.ok(registered.accessToken && registered.refreshToken);
  const storedUser = await prisma.user.findUnique({ where: { email: userEmail } });
  assert.match(storedUser.passwordHash, /^\$2[ab]\$12\$/);
  assert.notEqual(storedUser.passwordHash, userPassword);
  const storedRefresh = await prisma.refreshToken.findUnique({
    where: { tokenHash: createHash("sha256").update(registered.refreshToken).digest("hex") },
  });
  assert.ok(storedRefresh);
  assert.notEqual(storedRefresh.tokenHash, registered.refreshToken);

  const duplicate = await request("/api/auth/register", {
    method: "POST", body: json({ email: userEmail, password: userPassword }),
  });
  assert.equal(duplicate.status, 409);

  const invalidLogin = await request("/api/auth/login", {
    method: "POST", body: json({ email: userEmail, password: "wrong-password" }),
  });
  assert.equal(invalidLogin.status, 401);
  const loginResponse = await request("/api/auth/login", {
    method: "POST", body: json({ email: userEmail, password: userPassword }),
  });
  assert.equal(loginResponse.status, 200);

  const invalidAccess = await request("/api/books", { token: "not-a-jwt" });
  assert.equal(invalidAccess.status, 401);
  const expiredAccess = jwt.sign(
    { tokenType: "access", role: "USER" }, accessSecret,
    { algorithm: "HS256", subject: "expired-test-user", jwtid: randomUUID(), expiresIn: -1 },
  );
  assert.equal((await request("/api/books", { token: expiredAccess })).status, 401);

  const adminLoginResponse = await request("/api/auth/login", {
    method: "POST", body: json({ email: adminEmail, password: adminPassword }),
  });
  assert.equal(adminLoginResponse.status, 200);
  const admin = await adminLoginResponse.json();
  assert.equal(admin.user.role, "ADMIN");

  const createBody = { title: "RBAC verification book", author: "Test Author", genre: "Test" };
  const createdResponse = await request("/api/books", { method: "POST", token: admin.accessToken, body: json(createBody) });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json();

  assert.equal((await request("/api/books", {
    method: "POST", token: admin.accessToken,
    body: json({ title: "", author: "Test", genre: "Test", unsupported: true }),
  })).status, 400);
  assert.equal((await request(`/api/books/${created.id}`, {
    method: "PATCH", token: admin.accessToken, body: json({}),
  })).status, 400);
  assert.equal((await request(`/api/books/${created.id}`, {
    method: "PATCH", token: admin.accessToken, body: json({ available: "no" }),
  })).status, 400);

  const adminList = await request("/api/books", { token: admin.accessToken });
  assert.equal(adminList.status, 200);
  assert.ok((await adminList.json()).some((book) => book.id === created.id));
  const userList = await request("/api/books", { token: registered.accessToken });
  assert.equal(userList.status, 200);
  assert.ok((await userList.json()).some((book) => book.id === created.id));
  assert.equal((await request(`/api/books/${created.id}`, { token: registered.accessToken })).status, 200);
  assert.equal((await request("/api/books", { method: "POST", token: registered.accessToken, body: json(createBody) })).status, 403);
  assert.equal((await request(`/api/books/${created.id}`, { method: "PATCH", token: registered.accessToken, body: json({ available: false }) })).status, 403);
  assert.equal((await request(`/api/books/${created.id}`, { method: "DELETE", token: registered.accessToken })).status, 403);

  const updatedResponse = await request(`/api/books/${created.id}`, {
    method: "PATCH", token: admin.accessToken, body: json({ available: false }),
  });
  assert.equal(updatedResponse.status, 200);
  assert.equal((await updatedResponse.json()).available, false);
  assert.equal((await request(`/api/books/${created.id}`, { method: "DELETE", token: admin.accessToken })).status, 204);
  assert.equal((await request(`/api/books/${created.id}`, { token: admin.accessToken })).status, 404);
  const missingId = randomUUID();
  assert.equal((await request(`/api/books/${missingId}`, { method: "PATCH", token: admin.accessToken, body: json({ title: "Missing" }) })).status, 404);
  assert.equal((await request(`/api/books/${missingId}`, { method: "DELETE", token: admin.accessToken })).status, 404);

  const refreshResponse = await request("/api/auth/refresh", {
    method: "POST", body: json({ refreshToken: registered.refreshToken }),
  });
  assert.equal(refreshResponse.status, 200);
  const refreshed = await refreshResponse.json();
  assert.ok(refreshed.accessToken && refreshed.refreshToken);
  assert.equal((await request("/api/auth/refresh", { method: "POST", body: json({ refreshToken: registered.refreshToken }) })).status, 401);

  const expiredRefresh = jwt.sign(
    { tokenType: "refresh" }, process.env.JWT_REFRESH_SECRET,
    { algorithm: "HS256", subject: registered.user.id, jwtid: randomUUID(), expiresIn: -1 },
  );
  assert.equal((await request("/api/auth/refresh", { method: "POST", body: json({ refreshToken: expiredRefresh }) })).status, 401);
  assert.equal((await request("/api/auth/refresh", { method: "POST", body: json({ refreshToken: "invalid" }) })).status, 401);

  const logout = await request("/api/auth/logout", {
    method: "POST", token: refreshed.accessToken, body: json({ refreshToken: refreshed.refreshToken }),
  });
  assert.equal(logout.status, 204);
  assert.equal((await request("/api/books", { token: refreshed.accessToken })).status, 401);
  assert.equal((await request("/api/auth/refresh", { method: "POST", body: json({ refreshToken: refreshed.refreshToken }) })).status, 401);
});
