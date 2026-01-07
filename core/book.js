export class Book {
  constructor({ id, title, category, copies, minCopies, expiresAt }) {
    this.id = id;
    this.title = title;
    this.category = category;
    this.copies = copies;
    this.minCopies = minCopies;
    this.expiresAt = expiresAt;
  }
}
