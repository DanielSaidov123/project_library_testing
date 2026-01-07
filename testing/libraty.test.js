import assert from "assert";
import { test } from "node:test";
import { Library } from "../core/library.js"
import { Book } from "../core/book.js"


test("validateBook – valid book", () => {
  const lib = new Library();

  const result = lib.validateBook({
    id: "book-1",
    title: "JS",
    category: "Programming",
    copies: 3,
    minCopies: 1,
    expiresAt: null,
  });

  assert.strictEqual(result.valid, true);
  assert.deepStrictEqual(result.errors, {});
});

test("validateBook – invalid book", () => {
  const lib = new Library();

  const result = lib.validateBook({
    id: "",
    title: "",
    category: " ",
    copies: -1,
    minCopies: -2,
    expiresAt: "bad",
  });

  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.id);
  assert.ok(result.errors.title);
  assert.ok(result.errors.category);
  assert.ok(result.errors.copies);
  assert.ok(result.errors.minCopies);
  assert.ok(result.errors.expiresAt);
});


test("normalizeBook cleans data", () => {
  const lib = new Library();

  const book = lib.normalizeBook({
    id: " b1 ",
    title: " JS ",
    category: " Programming ",
    copies: "5",
    minCopies: "2",
    expiresAt: null,
  });

  assert.ok(book instanceof Book);
  assert.strictEqual(book.id, "b1");
  assert.strictEqual(book.copies, 5);
});

test("normalizeBook throws on invalid data", () => {
  const lib = new Library();

  assert.throws(() =>
    lib.normalizeBook({
      id: "",
      title: "JS",
      category: "Programming",
      copies: "abc",
      minCopies: 1,
      expiresAt: null,
    })
  );
});


test("addBook adds new book without mutating", () => {
  const lib = new Library([]);

  const updated = lib.addBook({
    id: "b1",
    title: "Book",
    category: "A",
    copies: 1,
    minCopies: 1,
    expiresAt: null,
  });

  assert.strictEqual(lib.books.length, 0);
  assert.strictEqual(updated.books.length, 1);
});

test("addBook fails on duplicate id", () => {
  const lib = new Library([
    new Book({
      id: "b1",
      title: "Book",
      category: "A",
      copies: 1,
      minCopies: 1,
      expiresAt: null,
    }),
  ]);

  assert.throws(() =>
    lib.addBook({
      id: "b1",
      title: "Dup",
      category: "A",
      copies: 1,
      minCopies: 1,
      expiresAt: null,
    })
  );
});

test("removeBook removes book", () => {
  const lib = new Library([
    new Book({
      id: "b1",
      title: "Book",
      category: "A",
      copies: 1,
      minCopies: 1,
      expiresAt: null,
    }),
  ]);

  const updated = lib.removeBook("b1");
  assert.strictEqual(updated.books.length, 0);
});

test("updateCopies prevents negative copies", () => {
  const lib = new Library([
    new Book({
      id: "b1",
      title: "Book",
      category: "A",
      copies: 1,
      minCopies: 1,
      expiresAt: null,
    }),
  ]);

  assert.throws(() => lib.updateCopies("b1", -5));
});

test("getLowCopyBooks sorted by urgency", () => {
  const lib = new Library([
    new Book({
      id: "b1",
      title: "A",
      category: "C",
      copies: 1,
      minCopies: 4,
      expiresAt: null,
    }),
    new Book({
      id: "b2",
      title: "B",
      category: "C",
      copies: 0,
      minCopies: 2,
      expiresAt: null,
    }),
  ]);

  const result = lib.getLowCopyBooks();
  assert.strictEqual(result[0].id, "b2");
  assert.strictEqual(result[1].id, "b1");
});

test("getExpiringBooks respects daysAhead", () => {
  const lib = new Library([
    new Book({
      id: "b1",
      title: "Soon",
      category: "C",
      copies: 1,
      minCopies: 1,
      expiresAt: "2026-01-03",
    }),
  ]);

  const result = lib.getExpiringBooks(5, "2026-01-01");
  assert.strictEqual(result.length, 1);
});


test("generatePurchaseList handles low + expiring", () => {
  const lib = new Library([
    new Book({
      id: "b1",
      title: "Book",
      category: "A",
      copies: 1,
      minCopies: 3,
      expiresAt: "2026-01-02",
    }),
  ]);

  const result = lib.generatePurchaseList({
    daysAhead: 7,
    today: "2026-01-01",
    replacementAmountStrategy: "useMinCopies",
  });

  assert.strictEqual(result.length, 1);
  assert.strictEqual(result[0].reason, "both");
  assert.strictEqual(result[0].amountToBuy, 3);
});


test("searchBooks is case-insensitive", () => {
  const lib = new Library([
    new Book({
      id: "b1",
      title: "JavaScript",
      category: "Programming",
      copies: 1,
      minCopies: 1,
      expiresAt: null,
    }),
  ]);

  const result = lib.searchBooks("javascript");
  assert.strictEqual(result.length, 1);
});

test("getLibrarySummary returns correct data", () => {
  const lib = new Library([
    new Book({
      id: "b1",
      title: "A",
      category: "C",
      copies: 2,
      minCopies: 1,
      expiresAt: null,
    }),
  ]);

  const summary = lib.getLibrarySummary("2026-01-01");

  assert.strictEqual(summary.totalBooks, 1);
  assert.strictEqual(summary.totalCopies, 2);
});
