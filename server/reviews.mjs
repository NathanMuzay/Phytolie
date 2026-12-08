// Public reviews shown on the landing page. One review per account, written by its owner:
// only signed-in people can post, anyone can read. Shown with a first name, never the e-mail.
import { HttpError } from './errors.mjs';

const CONTROL = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g;
const tidy = value => typeof value === 'string' ? value.replace(CONTROL, ' ').replace(/\s+/g, ' ').trim() : '';

export function cleanReview(input) {
  const name = tidy(input?.name);
  const text = tidy(input?.text);
  const rating = input?.rating;
  if (name.length < 1 || name.length > 40) throw new HttpError(400, 'Indiquez un prénom ou un pseudo de 1 à 40 caractères.');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, 'Choisissez une note de 1 à 5.');
  if (text.length < 10 || text.length > 400) throw new HttpError(400, 'Votre avis doit faire entre 10 et 400 caractères.');
  return { name, rating, text };
}

export function openReviews(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS reviews (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL, rating INTEGER NOT NULL, text TEXT NOT NULL, created INTEGER NOT NULL)`);
  const shape = row => ({ name: row.name, rating: row.rating, text: row.text, createdAt: new Date(row.created).toISOString() });
  return {
    list(limit = 12) {
      const rows = db.prepare('SELECT name, rating, text, created FROM reviews ORDER BY created DESC LIMIT ?').all(limit);
      const stats = db.prepare('SELECT COUNT(*) AS count, AVG(rating) AS average FROM reviews').get();
      return { reviews: rows.map(shape), count: stats.count, average: stats.count ? Math.round(stats.average * 10) / 10 : null };
    },
    mine(userId) {
      const row = db.prepare('SELECT name, rating, text, created FROM reviews WHERE user_id=?').get(userId);
      return { review: row ? shape(row) : null };
    },
    save(userId, input) {
      const { name, rating, text } = cleanReview(input);
      db.prepare(`INSERT INTO reviews VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET name=excluded.name, rating=excluded.rating, text=excluded.text, created=excluded.created`).run(userId, name, rating, text, Date.now());
      return this.mine(userId);
    },
    remove(userId) {
      db.prepare('DELETE FROM reviews WHERE user_id=?').run(userId);
      return { review: null };
    },
  };
}
