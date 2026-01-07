import { Book } from "./book.js";
export class Library {
  constructor(books = []) {
    this.books = [...books];
  }

  // =========================
  // 1) Validate & Normalize
  // =========================

  validateBook(book) {
    const errors = {};

    if (typeof book.id !== "string" || book.id.trim() === "")
      errors.id = "invalid";

    if (typeof book.title !== "string" || book.title.trim() === "")
      errors.title = "invalid";

    if (typeof book.category !== "string" || book.category.trim() === "")
      errors.category = "invalid";

    if (typeof book.copies !== "number" || book.copies < 0)
      errors.copies = "invalid";

    if (typeof book.minCopies !== "number" || book.minCopies < 0)
      errors.minCopies = "invalid";

    if (
      book.expiresAt !== null &&
      (typeof book.expiresAt !== "string" ||
        isNaN(Date.parse(book.expiresAt)))
    ) {
      errors.expiresAt = "invalid";
    }
    
    return {
      valid: Object.keys(errors).length === 0,
      errors,
    };
  }

  normalizeBook(book) {
    const cleaned = {
      id: book.id?.trim(),
      title: book.title?.trim(),
      category: book.category?.trim(),
      copies: Number(book.copies),
      minCopies: Number(book.minCopies),
      expiresAt:
        book.expiresAt === null ? null : book.expiresAt?.trim(),
    };

    const result = this.validateBook(cleaned);
    if (!result.valid) {
      throw new Error("Book normalization failed");
    }

    return new Book(cleaned);
  }

  // =================
  // 2) Manage Books
  // =================

  addBook(book) {
    const normalized = this.normalizeBook(book);

    if (this.books.some((b) => b.id === normalized.id)) {
      throw new Error("Book id already exists");
    }

    return new Library([...this.books, normalized]);
  }

  removeBook(bookId) {
    if (!this.books.some((b) => b.id === bookId)) {
      throw new Error("Book not found");
    }

    return new Library(this.books.filter((b) => b.id !== bookId));
  }

  updateCopies(bookId, delta) {
    let found = false;

    const updated = this.books.map((b) => {
      if (b.id !== bookId) return b;

      found = true;
      const newCopies = b.copies + delta;

      if (newCopies < 0) {
        throw new Error("Not enough copies");
      }

      return new Book({ ...b, copies: newCopies });
    });

    if (!found) throw new Error("Book not found");

    return new Library(updated);
  }

  // ==========================
  // 3) Low Copies & Expiration
  // ==========================

  getLowCopyBooks() {
    return this.books
      .filter(
        (b) => b.minCopies > 0 && b.copies < b.minCopies
      )
      .sort(
        (a, b) =>
          a.copies / a.minCopies - b.copies / b.minCopies
      );
  }

  getExpiringBooks(daysAhead, today) {
    const start = new Date(today);
    
    const end = new Date(today);
    end.setDate(end.getDate() + daysAhead);
    
    return this.books.filter((b) => {
      if (b.expiresAt === null) return false;
      const d = new Date(b.expiresAt);
      if (isNaN(d)) throw new Error("Invalid expiresAt");
      return d >= start && d <= end;
    });
  }

  // =================
  // 4) Purchase List
  // =================

  generatePurchaseList(options) {
    const { daysAhead, today, replacementAmountStrategy } =
      options;

    const low = this.getLowCopyBooks();
    const expiring = this.getExpiringBooks(daysAhead, today);

    const map = new Map();

    low.forEach((b) => {
      map.set(b.id, {
        title: b.title,
        category: b.category,
        amountToBuy: b.minCopies - b.copies,
        reason: "low_copies",
      });
    });

    expiring.forEach((b) => {
      const amount =
        replacementAmountStrategy === "useMinCopies"
          ? b.minCopies
          : 0;

      if (!map.has(b.id)) {
        map.set(b.id, {
          title: b.title,
          category: b.category,
          amountToBuy: amount,
          reason: "expiring_soon",
        });
      } else {
        const item = map.get(b.id);
        item.amountToBuy = Math.max(
          item.amountToBuy,
          amount
        );
        item.reason = "both";
      }
    });

    return [...map.values()].sort((a, b) => {
      if (a.category !== b.category) {
        return a.category.localeCompare(b.category);
      }
      return a.title.localeCompare(b.title);
    });
  }

  // =================
  // 5) Search & Summary
  // =================

  searchBooks(query) {
    const q = query.toLowerCase();

    return this.books
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q)
      )
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  getLibrarySummary(today) {
    return {
      totalBooks: this.books.length,
      totalCopies: this.books.reduce(
        (sum, b) => sum + b.copies,
        0
      ),
      lowCopyCount: this.getLowCopyBooks().length,
      expiringSoonCount: this.getExpiringBooks(7, today)
        .length,
    };
  }
}
