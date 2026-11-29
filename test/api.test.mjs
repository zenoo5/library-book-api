import assert from "node:assert/strict";
import "dotenv/config";
import { after, before, test } from "node:test";
import app from "../dist/app.js";
import { prisma } from "../dist/db/prisma.js";

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  await prisma.$disconnect();
});

async function request(path, options) {
  return fetch(`${baseUrl}${path}`, options);
}

test("health endpoint responds successfully", async () => {
  const response = await request("/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("book CRUD lifecycle and input errors", async () => {
  const createdResponse = await request("/api/books", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title: "Dune", author: "Frank Herbert", genre: "Science Fiction" }),
  });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json();
  assert.equal(created.available, true);
  assert.equal(typeof created.id, "string");

  const listResponse = await request("/api/books");
  assert.equal(listResponse.status, 200);
  const listed = await listResponse.json();
  assert.ok(listed.some((book) => book.id === created.id));

  const getResponse = await request(`/api/books/${created.id}`);
  assert.equal(getResponse.status, 200);
  assert.deepEqual(await getResponse.json(), created);

  const updatedResponse = await request(`/api/books/${created.id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ available: false }),
  });
  assert.equal(updatedResponse.status, 200);
  const updated = await updatedResponse.json();
  assert.equal(updated.title, created.title);
  assert.equal(updated.available, false);

  const emptyPatch = await request(`/api/books/${created.id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  assert.equal(emptyPatch.status, 400);
  assert.ok((await emptyPatch.json()).error.message);

  const invalidPost = await request("/api/books", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title: "", author: "A", genre: "Fiction", unsupported: true }),
  });
  assert.equal(invalidPost.status, 400);

  const invalidPatch = await request(`/api/books/${created.id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ available: "no" }),
  });
  assert.equal(invalidPatch.status, 400);

  const deleteResponse = await request(`/api/books/${created.id}`, { method: "DELETE" });
  assert.equal(deleteResponse.status, 204);
  assert.equal(await deleteResponse.text(), "");

  const missingGet = await request(`/api/books/${created.id}`);
  assert.equal(missingGet.status, 404);

  const missingDelete = await request(`/api/books/${created.id}`, { method: "DELETE" });
  assert.equal(missingDelete.status, 404);
  const unknownEndpoint = await request("/not-a-route");
  assert.equal(unknownEndpoint.status, 404);
});
