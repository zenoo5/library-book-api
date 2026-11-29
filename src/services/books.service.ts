import { prisma } from "../db/prisma.js";
import type { CreateBookInput, UpdateBookInput } from "../validation/book.schemas.js";

export function getAllBooks() {
  return prisma.book.findMany({ orderBy: { id: "asc" } });
}

export function getBookById(id: string) {
  return prisma.book.findUnique({ where: { id } });
}

export function createBook(input: CreateBookInput) {
  return prisma.book.create({ data: input });
}

export async function updateBook(id: string, input: UpdateBookInput) {
  try {
    return await prisma.book.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.author !== undefined ? { author: input.author } : {}),
        ...(input.genre !== undefined ? { genre: input.genre } : {}),
        ...(input.available !== undefined ? { available: input.available } : {}),
      },
    });
  } catch (error) {
    if (isMissingRecord(error)) return undefined;
    throw error;
  }
}

export async function deleteBook(id: string): Promise<boolean> {
  try {
    await prisma.book.delete({ where: { id } });
    return true;
  } catch (error) {
    if (isMissingRecord(error)) return false;
    throw error;
  }
}

function isMissingRecord(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2025";
}
