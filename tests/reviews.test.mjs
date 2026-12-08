import test from 'node:test';
import assert from 'node:assert/strict';
import { openAccounts } from '../server/accounts.mjs';
import { openReviews, cleanReview } from '../server/reviews.mjs';

test('Reviews: one per account, public list without e-mails, owner can edit and delete', async () => {
  const store = openAccounts(':memory:');
  const reviews = openReviews(store.db);
  const a = await store.register({ email: 'a@example.test', password: 'Password-1234' });
  const b = await store.register({ email: 'b@example.test', password: 'Password-5678' });
  assert.deepEqual(reviews.list(), { reviews: [], count: 0, average: null });
  reviews.save(a.user.id, { name: 'Léa', rating: 5, text: 'Mes fougères ne sèchent plus.' });
  reviews.save(b.user.id, { name: 'Sam', rating: 4, text: 'Le plan de la maison est très pratique.' });
  reviews.save(a.user.id, { name: 'Léa', rating: 4, text: 'Toujours ravie, deux mois après.' });
  const list = reviews.list();
  assert.equal(list.count, 2);
  assert.equal(list.average, 4);
  assert.ok(!JSON.stringify(list).includes('@'));
  assert.equal(reviews.mine(a.user.id).review.text, 'Toujours ravie, deux mois après.');
  reviews.remove(a.user.id);
  assert.equal(reviews.list().count, 1);
  store.close();
});

test('Review input is trimmed and bounded', () => {
  assert.deepEqual(cleanReview({ name: '  Léa\u202e ', rating: 5, text: ' Très   bonne\n appli. ' }), { name: 'Léa', rating: 5, text: 'Très bonne appli.' });
  for (const bad of [{ name: '', rating: 5, text: 'assez long texte' }, { name: 'Léa', rating: 6, text: 'assez long texte' }, { name: 'Léa', rating: 4.5, text: 'assez long texte' }, { name: 'Léa', rating: 3, text: 'court' }, { name: 'x'.repeat(41), rating: 3, text: 'assez long texte' }]) {
    assert.throws(() => cleanReview(bad), error => error.status === 400);
  }
});
