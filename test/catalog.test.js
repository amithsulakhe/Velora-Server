import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createVoiceSession, runVoiceTool } from '../src/controllers/voiceController.js';
import { buildBulkCatalog } from '../src/seed/bulk.js';
import { searchProducts } from '../src/services/productService.js';
import { makeProduct, makeShopper, startDb, stopDb } from './helpers.js';

let memory;

before(async () => {
  memory = await startDb();
});

after(async () => {
  await stopDb(memory);
});

/** Runs an Express handler without a server and resolves with what it sent. */
function invoke(handler, req) {
  return new Promise((resolve, reject) => {
    const res = { json: (body) => resolve(body) };
    handler(req, res, reject);
  });
}

test('product pages are stable, complete, and report hasMore', async () => {
  for (let index = 0; index < 7; index += 1) {
    // Equal ratings on purpose: ordering must still be deterministic across pages.
    await makeProduct({ slug: `page-item-${index}`, name: `Page item ${index}`, rating: 4, reviewCount: 10 });
  }
  const seen = [];
  const flags = [];
  for (let page = 1; page <= 3; page += 1) {
    const result = await searchProducts({ query: 'page item', limit: 3, page, skipTotal: page > 1 });
    flags.push(result.hasMore);
    seen.push(...result.products.map((product) => product.id));
    if (page === 1) assert.equal(result.total, 7);
    else assert.equal(result.total, null);
  }
  assert.deepEqual(flags, [true, true, false]);
  assert.equal(seen.length, 7);
  assert.equal(new Set(seen).size, 7, 'no product repeats across pages');
});

test('list pages are slim: card fields only', async () => {
  await makeProduct({ slug: 'slim-item', name: 'Slim item', description: 'A very long description' });
  const slim = await searchProducts({ query: 'slim item', slim: true });
  const card = slim.products[0];
  assert.equal(card.name, 'Slim item');
  assert.equal(card.description, undefined);
  assert.equal(card.specifications, undefined);
  assert.ok(card.image || card.images?.length === 0);
});

test('biggest-discount sort orders across the whole catalogue', async () => {
  await makeProduct({ slug: 'disc-10', name: 'Discount widget ten', price: 1000, discountPrice: 900 });
  await makeProduct({ slug: 'disc-50', name: 'Discount widget fifty', price: 1000, discountPrice: 500 });
  await makeProduct({ slug: 'disc-30', name: 'Discount widget thirty', price: 1000, discountPrice: 700 });
  const result = await searchProducts({ query: 'discount widget', sortBy: 'discount' });
  assert.deepEqual(result.products.map((product) => product.name), [
    'Discount widget fifty', 'Discount widget thirty', 'Discount widget ten',
  ]);
});

test('bulk catalogue is deterministic and keeps specs in line with price', () => {
  const categoryIds = Object.fromEntries([
    'mobiles', 'laptops', 'headphones', 'tvs', 'smart-watches', 'shoes', 'mens-clothing', 'womens-clothing', 'home-appliances', 'accessories',
  ].map((slug) => [slug, `${slug}-id`]));
  const first = buildBulkCatalog(1200, categoryIds, 7);
  const second = buildBulkCatalog(1200, categoryIds, 7);
  assert.equal(first.products.length, 1200);
  assert.deepEqual(
    first.products.slice(0, 50).map(({ name, slug, effectivePrice }) => [name, slug, effectivePrice]),
    second.products.slice(0, 50).map(({ name, slug, effectivePrice }) => [name, slug, effectivePrice]),
  );
  assert.equal(new Set(first.products.map((product) => product.slug)).size, 1200, 'slugs are unique');
  assert.ok(first.products.every((product) => product.generated && product.effectivePrice > 0 && product.effectivePrice <= product.price));

  const specOf = (product, key) => product.specifications.find((entry) => entry.key.toLowerCase() === key)?.value;
  const laptops = first.products.filter((product) => product.categorySlug === 'laptops');
  const average = (list) => list.reduce((sum, product) => sum + product.price, 0) / list.length;
  const big = laptops.filter((product) => specOf(product, 'ram') === '32GB');
  const small = laptops.filter((product) => specOf(product, 'ram') === '8GB');
  assert.ok(big.length > 5 && small.length > 5);
  assert.ok(average(big) > average(small) * 1.5, '32GB laptops cost clearly more than 8GB laptops');
});

test('voice session is minted server-side with tools and no secret in the reply', async () => {
  process.env.OPENAI_API_KEY = 'sk-test-key-for-unit-test';
  const realFetch = globalThis.fetch;
  let sent;
  globalThis.fetch = async (url, init) => {
    sent = { url, init, body: JSON.parse(init.body) };
    return { ok: true, json: async () => ({ value: 'ek_unit_test', expires_at: 1900000000 }), text: async () => '' };
  };
  try {
    const reply = await invoke(createVoiceSession, { body: { pageContext: { pageType: 'home' } }, user: null });
    assert.equal(reply.clientSecret, 'ek_unit_test');
    assert.equal(typeof reply.serverTime, 'number');
    assert.equal(JSON.stringify(reply).includes('sk-test-key'), false);

    assert.match(sent.url, /\/v1\/realtime\/client_secrets$/);
    assert.equal(sent.init.headers.Authorization, 'Bearer sk-test-key-for-unit-test');
    assert.equal(sent.body.session.type, 'realtime');
    assert.match(sent.body.session.instructions, /live voice conversation/);
    const names = sent.body.session.tools.map((tool) => tool.name);
    assert.ok(names.includes('searchProducts') && names.includes('placeOrder'));
    assert.ok(sent.body.session.tools.every((tool) => tool.strict === undefined));
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('voice tool endpoint runs known tools and refuses unknown ones', async () => {
  await makeProduct({ slug: 'voice-phone', name: 'Voice Phone Z', price: 30000, discountPrice: 28000 });
  const reply = await invoke(runVoiceTool, {
    body: { name: 'searchProducts', arguments: JSON.stringify({ query: 'voice phone', maxPrice: 50000 }), pageContext: { pageType: 'home' } },
    user: null,
  });
  const output = JSON.parse(reply.output);
  assert.equal(output.ok, true);
  assert.equal(reply.step.state, 'done');
  assert.equal(reply.step.label, 'Finding products');
  assert.ok(reply.ui.some((event) => event.type === 'product_results'));

  await assert.rejects(
    () => invoke(runVoiceTool, { body: { name: 'dropDatabase', arguments: '{}' }, user: null }),
    (error) => error.code === 'UNKNOWN_TOOL' && error.status === 400,
  );
});

test('voice tools keep the confirmation gate and login checks', async () => {
  const user = await makeShopper('Voice', 'voice@example.com');
  const asShopper = { _id: user._id, name: user.name };

  const guest = await invoke(runVoiceTool, { body: { name: 'getCart', arguments: '{}' }, user: null });
  assert.equal(JSON.parse(guest.output).error.code, 'AUTH_REQUIRED');
  assert.equal(guest.step.state, 'error');

  const blocked = await invoke(runVoiceTool, {
    body: { name: 'placeOrder', arguments: '{}', userMessage: 'yes place it', turnStartedAt: Date.now() },
    user: asShopper,
  });
  assert.equal(JSON.parse(blocked.output).error.code, 'CONFIRMATION_REQUIRED');
});
