# Library Book Management API

A minimal REST API foundation built with Node.js, Express 5, and TypeScript.

## Setup

```sh
npm install
```

Copy `.env.example` to `.env` if you want to configure the port. The default port is `3000`.

## Run

```sh
npm run dev
```

The health endpoint is `GET http://localhost:3000/health` and returns `{ "status": "ok" }`.

Use `npm run typecheck` to check types, `npm run build` to compile, and `npm start` to run the compiled server.
