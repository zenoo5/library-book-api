import express from "express";
import booksRouter from "./routes/books.routes.js";

const app = express();

app.use(express.json());

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use("/books", booksRouter);

export default app;
