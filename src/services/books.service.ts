import { randomUUID } from "node:crypto";
import type { Book } from "../models/book.model.js";
import type { CreateBookInput, UpdateBookInput } from "../validation/book.schemas.js";

const books = new Map<string, Book>();

export function getAllBooks(): Book[] {
  return [...books.values()];
}

export function getBookById(id: string): Book | undefined {
  return books.get(id);
}

export function createBook(input: CreateBookInput): Book {
  const book: Book = { id: randomUUID(), ...input };
  books.set(book.id, book);
  return book;
}

export function updateBook(id: string, input: UpdateBookInput): Book | undefined {
  const current = books.get(id);
  if (!current) return undefined;
  const updated: Book = { ...current };
  if (input.title !== undefined) updated.title = input.title;
  if (input.author !== undefined) updated.author = input.author;
  if (input.genre !== undefined) updated.genre = input.genre;
  if (input.available !== undefined) updated.available = input.available;
  books.set(id, updated);
  return updated;
}

export function deleteBook(id: string): boolean {
  return books.delete(id);
}
