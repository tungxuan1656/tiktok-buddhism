import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyScheduledRow } from '../scripts/lib/tiktok-schedule-proof.mjs';
import { preferredFavorite } from '../scripts/lib/tiktok-favorites.mjs';

const expected = { account: 'creator', existing: ['/@creator/photo/1'], description: 'Episode title\n\nOriginal request', dates: ['Dec 2, 7:40 PM'] };
const post = { path: '/@creator/photo/2', caption: 'Episode title\nOriginal request', date: 'Dec 2, 7:40\u202fPM', scheduled: true, visibility: 'Everyone' };

test('accepts only one verified new scheduled public post', () => {
  const old = { ...post, path: expected.existing[0] };
  assert.equal(verifyScheduledRow([old, post], expected), 'scheduled');
  assert.equal(verifyScheduledRow([old], expected), 'post_unconfirmed');
  assert.equal(verifyScheduledRow([post, { ...post, path: '/@creator/photo/3' }], expected), 'post_unconfirmed');
  assert.equal(verifyScheduledRow([{ ...post, caption: 'Episode title' }], expected), 'post_unconfirmed');
  assert.equal(verifyScheduledRow([{ ...post, path: '/@someone/photo/2' }], expected), 'post_unconfirmed');
});

test('accepts the observed Saigon label but rejects another offset', () => {
  assert.equal(verifyScheduledRow([{ ...post, date: `${post.date} (GMT+7) Saigon` }], expected), 'scheduled');
  assert.equal(verifyScheduledRow([{ ...post, date: `${post.date} (GMT+8) Saigon` }], expected), 'schedule_unconfirmed');
});

test('rotates three distinct Favorites for consecutive episode codes', () => {
  const sounds = ['T52', 'T53', 'T54', 'T55'].map(preferredFavorite);
  assert.equal(sounds[0], 'Vạn Cương');
  assert.equal(new Set(sounds.slice(0, 3)).size, 3);
  assert.equal(sounds[3], sounds[0]);
});

test('rejects a different time, stage or visibility', () => {
  assert.equal(verifyScheduledRow([{ ...post, date: 'Dec 2, 7:45 PM' }], expected), 'schedule_unconfirmed');
  assert.equal(verifyScheduledRow([{ ...post, scheduled: false }], expected), 'schedule_unconfirmed');
  assert.equal(verifyScheduledRow([{ ...post, visibility: 'Only you' }], expected), 'privacy_unconfirmed');
});
