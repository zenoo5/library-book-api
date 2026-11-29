import type { Request, Response } from "express";
import { createBookSchema, updateBookSchema } from "../validation/book.schemas.js";
import * as booksService from "../services/books.service.js";
import { HttpError } from "../middleware/error-handler.js";

export async function listBooks(_request: Request, response: Response): Promise<void> {
  response.status(200).json(await booksService.getAllBooks());
}

export async function getBookById(request: Request<{ id: string }>, response: Response): Promise<void> {
  const book = await booksService.getBookById(request.params.id);
  if (!book) throw new HttpError(404, "Book not found");
  response.status(200).json(book);
}

export async function createBook(request: Request, response: Response): Promise<void> {
  const parsed = createBookSchema.safeParse(request.body);
  if (!parsed.success) throw new HttpError(400, "Invalid book data", parsed.error.issues);
  const book = await booksService.createBook(parsed.data);
  response.status(201).json(book);
}

export async function updateBook(request: Request<{ id: string }>, response: Response): Promise<void> {
  const parsed = updateBookSchema.safeParse(request.body);
  if (!parsed.success) throw new HttpError(400, "Invalid book data", parsed.error.issues);
  const book = await booksService.updateBook(request.params.id, parsed.data);
  if (!book) throw new HttpError(404, "Book not found");
  response.status(200).json(book);
}

export async function deleteBook(request: Request<{ id: string }>, response: Response): Promise<void> {
  const deleted = await booksService.deleteBook(request.params.id);
  if (!deleted) throw new HttpError(404, "Book not found");
  response.status(204).end();
}
