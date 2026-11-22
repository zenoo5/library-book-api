import type { Request, Response } from "express";
import { createBookSchema, updateBookSchema } from "../validation/book.schemas.js";
import * as booksService from "../services/books.service.js";
import { HttpError } from "../middleware/error-handler.js";

export function listBooks(_request: Request, response: Response): void {
  response.status(200).json(booksService.getAllBooks());
}

export function getBookById(request: Request<{ id: string }>, response: Response): void {
  const book = booksService.getBookById(request.params.id);
  if (!book) throw new HttpError(404, "Book not found");
  response.status(200).json(book);
}

export function createBook(request: Request, response: Response): void {
  const parsed = createBookSchema.safeParse(request.body);
  if (!parsed.success) throw new HttpError(400, "Invalid book data", parsed.error.issues);
  const book = booksService.createBook(parsed.data);
  response.status(201).json(book);
}

export function updateBook(request: Request<{ id: string }>, response: Response): void {
  const parsed = updateBookSchema.safeParse(request.body);
  if (!parsed.success) throw new HttpError(400, "Invalid book data", parsed.error.issues);
  const book = booksService.updateBook(request.params.id, parsed.data);
  if (!book) throw new HttpError(404, "Book not found");
  response.status(200).json(book);
}

export function deleteBook(request: Request<{ id: string }>, response: Response): void {
  const deleted = booksService.deleteBook(request.params.id);
  if (!deleted) throw new HttpError(404, "Book not found");
  response.status(204).end();
}
