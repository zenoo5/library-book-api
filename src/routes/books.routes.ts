import { Router } from "express";
import { authenticate, requireRole } from "../middleware/authentication.js";
import {
  createBook,
  deleteBook,
  getBookById,
  listBooks,
  updateBook,
} from "../controllers/books.controller.js";

const booksRouter = Router();

booksRouter.use(authenticate);
booksRouter.get("/", listBooks);
booksRouter.get("/:id", getBookById);
booksRouter.post("/", requireRole("ADMIN"), createBook);
booksRouter.patch("/:id", requireRole("ADMIN"), updateBook);
booksRouter.delete("/:id", requireRole("ADMIN"), deleteBook);

export default booksRouter;
