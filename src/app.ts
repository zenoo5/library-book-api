import express from "express";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import authRouter from "./routes/auth.routes.js";
import booksRouter from "./routes/books.routes.js";

const app = express();

app.use(express.json());

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/books", booksRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
