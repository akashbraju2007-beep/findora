import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateReportCode,
  sanitizeImageUrl,
  rankCandidatesForMatching,
  validateReportStep,
  filterItems,
} from './matching';
import type { ItemReport } from './types';

const makeItem = (overrides: Partial<ItemReport>): ItemReport => ({
  id: 1,
  reportCode: 'FND-F-100001',
  type: 'found',
  userId: null,
  reporterName: 'Alex Mercer',
  reporterEmail: 'alex@example.com',
  itemName: 'Silver Wireless Headphones',
  category: 'Electronics',
  description: 'Matte silver over-ear noise canceling headphones with slight scuff on right earcup.',
  imageUrl: '/src/assets/images/item_headphones_silver_1796883959224.jpg',
  location: 'Terminal 2 Gate B14 Lounge',
  eventDate: '2026-12-08T15:00',
  distinguishingFeatures: 'Tiny scratch on right earcup and gray fabric headband',
  conditionOrStatus: 'Good condition',
  additionalInfo: 'Turned in to lounge desk',
  investigationStatus: 'investigating',
  createdAt: '2026-12-08T16:00:00.000Z',
  ...overrides,
});

test('generateReportCode produces properly prefixed unique codes', () => {
  assert.equal(generateReportCode('lost', 12345), 'FND-L-112345');
  assert.equal(generateReportCode('found', 42), 'FND-F-100042');
  assert.match(generateReportCode('lost'), /^FND-L-\d{6}$/);
  assert.match(generateReportCode('found'), /^FND-F-\d{6}$/);
});

test('sanitizeImageUrl allows bundled assets, safe data images, and https URLs while rejecting unsafe schemes', () => {
  assert.equal(
    sanitizeImageUrl('/src/assets/images/item_headphones_silver_1796883959224.jpg'),
    '/src/assets/images/item_headphones_silver_1796883959224.jpg',
  );
  assert.equal(
    sanitizeImageUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='),
    'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
  );
  assert.equal(sanitizeImageUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeImageUrl('data:image/svg+xml;base64,PHN2Zz4='), null);
  assert.equal(sanitizeImageUrl('/src/assets/images/../../etc/passwd.jpg'), null);
});

test('rankCandidatesForMatching ranks matching opposite-type items above unrelated items', () => {
  const pool: ItemReport[] = [
    makeItem({
      id: 10,
      type: 'found',
      itemName: 'Cognac Leather Wallet',
      category: 'Wallets',
      description: 'Brown leather bifold wallet found on subway bench.',
      location: 'Central Metro Platform 3',
      eventDate: '2026-12-05T09:00',
    }),
    makeItem({
      id: 11,
      type: 'found',
      itemName: 'Matte Silver Over-Ear Headphones',
      category: 'Electronics',
      description: 'Silver noise-canceling headphones with fabric headband and scratch on right earcup.',
      location: 'Terminal 2 Gate B14 Security Lounge',
      eventDate: '2026-12-08T16:15',
    }),
    makeItem({
      id: 12,
      type: 'lost',
      itemName: 'Matte Silver Headphones',
      category: 'Electronics',
    }),
  ];

  const ranked = rankCandidatesForMatching(
    {
      type: 'lost',
      itemName: 'Silver Wireless Headphones',
      category: 'Electronics',
      description: 'Over-ear matte silver noise canceling headphones with gray headband.',
      location: 'Terminal 2 Gate B14',
      eventDate: '2026-12-08T15:00',
      distinguishingFeatures: 'Small scratch on right earcup',
    },
    pool,
  );

  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].candidate.id, 11);
  assert.ok(ranked[0].preScore > ranked[1].preScore);
});

test('validateReportStep catches missing required fields and accepts valid inputs', () => {
  const badStep1 = validateReportStep(1, { itemName: 'Hi', category: 'Electronics', description: 'short' });
  assert.equal(badStep1.valid, false);
  assert.ok(badStep1.errors.itemName);
  assert.ok(badStep1.errors.description);

  const okStep1 = validateReportStep(1, {
    itemName: 'Silver Headphones',
    category: 'Electronics',
    description: 'Matte silver over-ear wireless headphones left near boarding gate.',
  });
  assert.equal(okStep1.valid, true);

  const badStep3 = validateReportStep(3, {
    location: 'T2',
    eventDate: '',
    reporterName: 'A',
    reporterEmail: 'not-an-email',
  });
  assert.equal(badStep3.valid, false);
  assert.ok(badStep3.errors.location);
  assert.ok(badStep3.errors.eventDate);
  assert.ok(badStep3.errors.reporterEmail);
});

test('filterItems filters by type, category, and search query', () => {
  const items: ItemReport[] = [
    makeItem({ id: 1, type: 'lost', category: 'Electronics', itemName: 'Silver Headphones', location: 'Airport' }),
    makeItem({ id: 2, type: 'found', category: 'Wallets', itemName: 'Leather Wallet', location: 'Library' }),
    makeItem({ id: 3, type: 'found', category: 'Keys', itemName: 'Car Key Fob', location: 'Parking Garage' }),
  ];

  assert.equal(filterItems(items, { type: 'found' }).length, 2);
  assert.equal(filterItems(items, { category: 'Wallets' }).length, 1);
  assert.equal(filterItems(items, { query: 'parking' }).length, 1);
  assert.equal(filterItems(items, { type: 'lost', category: 'Keys' }).length, 0);
});
