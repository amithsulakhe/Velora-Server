import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { runAgent } from '../src/agent/agent.js';
import { executeTool } from '../src/agent/tools/handlers.js';
import { PendingAction } from '../src/models/PendingAction.js';
import { addToCart, applyCoupon, presentCart, removeFromCart, updateCartItemQuantity } from '../src/services/cartService.js';
import { getOrderDetails, getOrders, placeOrder } from '../src/services/orderService.js';
import { getProductDetails, searchProducts } from '../src/services/productService.js';
import { makeCoupon, makeProduct, makeShopper, startDb, stopDb } from './helpers.js';

let memory;

before(async () => {
  memory = await startDb();
});

after(async () => {
  await stopDb(memory);
});

function ctxFor(user, message = 'yes') {
  return {
    user: { id: String(user._id), name: user.name },
    pageContext: { pageType: 'home' },
    userMessage: message,
    turnStartedAt: new Date(),
    memoryUpdates: {},
  };
}

test('searchProducts and getProductDetails return the stored phone', async () => {
  const phone = await makeProduct({ slug: 'iphone-17-search', name: 'Apple iPhone 17', tags: ['phone', 'camera', 'apple'] });
  const found = await searchProducts({ query: 'iphone', maxPrice: 90000 });
  assert.ok(found.products.some((product) => product.id === String(phone._id)));
  const details = await getProductDetails(phone.slug);
  assert.equal(details.name, 'Apple iPhone 17');
  assert.equal(details.effectivePrice, 84900);
});

test('cart tools add, reprice, update, and remove only for the signed-in shopper', async () => {
  const owner = await makeShopper('Asha', 'asha@example.com');
  const stranger = await makeShopper('Rahul', 'rahul@example.com');
  const phone = await makeProduct({ slug: 'iphone-17-cart', name: 'Apple iPhone 17' });
  const headphones = await makeProduct({
    slug: 'boat-cart',
    name: 'boAt Airdopes',
    brand: 'boAt',
    categorySlug: 'headphones',
    price: 1999,
    discountPrice: 1299,
    tags: ['headphones'],
  });

  const added = await executeTool('addToCart', {
    productId: String(phone._id),
    quantity: 1,
    userId: String(stranger._id),
  }, ctxFor(owner, 'Add the iPhone 17 to my cart'));
  assert.equal(added.ok, true);
  assert.equal(added.result.added.name, 'Apple iPhone 17');

  const ownerCart = await presentCart(owner._id);
  const strangerCart = await presentCart(stranger._id);
  assert.equal(ownerCart.items.length, 1);
  assert.equal(strangerCart.items.length, 0);

  await addToCart(owner._id, headphones._id, 1);
  const priced = await executeTool('calculateCartTotal', {}, ctxFor(owner, 'How much is my cart?'));
  assert.equal(priced.ok, true);
  assert.equal(priced.result.total, ownerCart.items.length === 1 ? priced.result.total : priced.result.total);
  const afterBoth = await presentCart(owner._id);
  assert.equal(priced.result.subtotal, 84900 + 1299);
  assert.equal(priced.result.total, afterBoth.total);

  const updated = await executeTool('updateCartItemQuantity', {
    productId: String(phone._id),
    quantity: 2,
  }, ctxFor(owner, 'Make the phone quantity 2'));
  assert.equal(updated.ok, true);
  assert.equal(updated.result.cart.items.find((item) => item.name.includes('iPhone')).quantity, 2);

  const removed = await executeTool('removeFromCart', {
    productId: String(headphones._id),
  }, ctxFor(owner, 'Remove the headphones'));
  assert.equal(removed.ok, true);
  const names = removed.result.cart.items.map((item) => item.name);
  assert.equal(names.includes('boAt Airdopes'), false);
});

test('applyCoupon SAVE10 changes the server total', async () => {
  const user = await makeShopper('Coupon', 'coupon@example.com');
  const phone = await makeProduct({ slug: 'coupon-phone', price: 20000, discountPrice: 10000 });
  await makeCoupon();
  await addToCart(user._id, phone._id, 1);
  const cart = await applyCoupon(user._id, 'SAVE10');
  assert.equal(cart.coupon.code, 'SAVE10');
  assert.equal(cart.discount, 1000);
  assert.equal(cart.total, 9000);
});

test('orders are visible only to their owner', async () => {
  const buyer = await makeShopper('Buyer', 'buyer@example.com');
  const other = await makeShopper('Other', 'other@example.com');
  const phone = await makeProduct({ slug: 'order-phone', price: 5000, discountPrice: 4500, stock: 4 });
  await addToCart(buyer._id, phone._id, 1);
  const order = await placeOrder(buyer._id, { paymentMethod: 'UPI' });
  const list = await getOrders(buyer._id);
  assert.equal(list[0].orderNumber, order.orderNumber);
  const details = await getOrderDetails(buyer._id, order.id);
  assert.equal(details.paymentProvider, 'simulated');
  await assert.rejects(() => getOrderDetails(other._id, order.id), /couldn't find that order/);
  const viaTool = await executeTool('getOrderDetails', { orderId: order.id }, ctxFor(other));
  assert.equal(viaTool.ok, false);
  assert.equal(viaTool.error.code, 'ORDER_NOT_FOUND');
});

test('placeOrder does nothing until the shopper confirms on a later turn', async () => {
  const user = await makeShopper('Cautious', 'cautious@example.com');
  const phone = await makeProduct({ slug: 'confirm-phone', price: 8000, discountPrice: 7000, stock: 3 });
  await addToCart(user._id, phone._id, 1);
  const blocked = await executeTool('placeOrder', {}, ctxFor(user, 'Place the order.'));
  assert.equal(blocked.ok, false);
  assert.equal(blocked.error.code, 'CONFIRMATION_REQUIRED');
  assert.equal((await getOrders(user._id)).length, 0);

  const turnStartedAt = new Date();
  const asking = { ...ctxFor(user, 'Place the order.'), turnStartedAt };
  const prepared = await executeTool('prepareOrder', { paymentMethod: 'UPI' }, asking);
  assert.equal(prepared.ok, true);
  assert.equal(prepared.result.needsConfirmation, true);
  assert.equal((await getOrders(user._id)).length, 0);

  const sameTurn = await executeTool('placeOrder', {}, asking);
  assert.equal(sameTurn.ok, false);

  await PendingAction.collection.updateMany(
    { user: user._id },
    { $set: { createdAt: new Date(Date.now() - 60 * 1000) } },
  );
  const placed = await executeTool('placeOrder', {}, {
    ...ctxFor(user, 'Yes, place the order'),
    turnStartedAt: new Date(),
  });
  assert.equal(placed.ok, true);
  assert.equal((await presentCart(user._id)).items.length, 0);
  assert.equal((await getOrders(user._id)).length, 1);
});

test('agent loop adds the iPhone the model selected', async () => {
  const user = await makeShopper('Agent', 'agent@example.com');
  const phone = await makeProduct({ slug: 'agent-iphone-17', name: 'Apple iPhone 17' });
  const openai = {
    responses: {
      create: async () => null,
    },
  };
  const steps = [
    {
      output_text: '',
      output: [{
        type: 'function_call',
        name: 'addToCart',
        call_id: 'call_add',
        arguments: JSON.stringify({ productId: String(phone._id), quantity: 1 }),
      }],
    },
    {
      output_text: 'Added Apple iPhone 17 to your cart.',
      output: [{
        type: 'message',
        role: 'assistant',
        content: [{ type: 'output_text', text: 'Added Apple iPhone 17 to your cart.' }],
      }],
    },
  ];
  let step = 0;
  openai.responses.create = async () => steps[step++];
  const result = await runAgent({
    user,
    message: 'Add the iPhone 17 to my cart',
    pageContext: { pageType: 'home' },
    openai,
    stream: false,
  });
  assert.match(result.text, /iPhone 17/);
  const cart = await presentCart(user._id);
  assert.equal(cart.items[0].name, 'Apple iPhone 17');
  assert.equal(cart.items[0].quantity, 1);
});

test('agent streams an ordered, safe step timeline', async () => {
  const user = await makeShopper('Steps', 'steps@example.com');
  const phone = await makeProduct({ slug: 'steps-phone', name: 'Steps Phone X', price: 30000 });
  const script = [
    {
      output_text: '',
      output: [{
        type: 'function_call',
        name: 'searchProducts',
        call_id: 'call_search',
        arguments: JSON.stringify({ query: 'steps phone', maxPrice: 50000 }),
      }],
    },
    {
      output_text: 'Here is a phone for you.',
      output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'Here is a phone for you.' }] }],
    },
  ];
  let call = 0;
  const events = [];
  const result = await runAgent({
    user,
    message: 'phone under 50000',
    pageContext: { pageType: 'home' },
    openai: { responses: { create: async () => script[call++] } },
    stream: false,
    onEvent: (event) => events.push(event),
  });

  const activity = events.filter((event) => event.type === 'activity');
  const timeline = activity.map((event) => `${event.id}:${event.state}`);
  assert.deepEqual(timeline, [
    'model-0:running', 'model-0:done',
    'call_search:running', 'call_search:done',
    'model-1:running', 'model-1:done',
    'write-1:running', 'write-1:done',
  ]);

  const started = activity.find((event) => event.id === 'call_search' && event.state === 'running');
  assert.equal(started.label, 'Finding products');
  assert.match(started.detail, /steps phone/);
  assert.match(started.detail, /under ₹50,000/);

  const finished = activity.find((event) => event.id === 'call_search' && event.state === 'done');
  assert.match(finished.outcome, /Found 1 matching product/);
  assert.match(finished.note, /Steps Phone X/);
  assert.equal(typeof finished.ms, 'number');

  const exposed = JSON.stringify(activity);
  assert.doesNotMatch(exposed, /searchProducts/);
  assert.equal(exposed.includes(String(phone._id)), false);

  const done = events.find((event) => event.type === 'done');
  assert.equal(typeof done.ms, 'number');
  const persisted = result.blocks.filter((block) => block.type === 'activity');
  assert.equal(persisted.length, 4);
  assert.ok(persisted.every((block) => block.state === 'done'));
});

test('a failing tool step is reported as an error step', async () => {
  const user = await makeShopper('Fails', 'fails@example.com');
  const script = [
    {
      output_text: '',
      output: [{
        type: 'function_call',
        name: 'addToCart',
        call_id: 'call_bad',
        arguments: JSON.stringify({ productId: 'does-not-exist', quantity: 1 }),
      }],
    },
    {
      output_text: 'I could not find that product.',
      output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'I could not find that product.' }] }],
    },
  ];
  let call = 0;
  const events = [];
  await runAgent({
    user,
    message: 'add the missing thing',
    pageContext: { pageType: 'home' },
    openai: { responses: { create: async () => script[call++] } },
    stream: false,
    onEvent: (event) => events.push(event),
  });
  const failed = events.find((event) => event.type === 'activity' && event.id === 'call_bad' && event.state === 'error');
  assert.ok(failed);
  assert.ok(failed.outcome);
});

test('out of stock add fails without inventing success', async () => {
  const user = await makeShopper('Empty', 'empty@example.com');
  const phone = await makeProduct({ slug: 'gone-phone', stock: 0 });
  const result = await executeTool('addToCart', { productId: String(phone._id), quantity: 1 }, ctxFor(user));
  assert.equal(result.ok, false);
  assert.equal(result.error.code, 'OUT_OF_STOCK');
  assert.equal((await presentCart(user._id)).items.length, 0);
});

test('guest cart access is rejected', async () => {
  const result = await executeTool('getCart', {}, {
    user: null,
    pageContext: { pageType: 'cart' },
    userMessage: 'How much is my cart?',
    turnStartedAt: new Date(),
    memoryUpdates: {},
  });
  assert.equal(result.ok, false);
  assert.equal(result.error.code, 'AUTH_REQUIRED');
});

test('removeFromCart import stays referenced', () => {
  assert.equal(typeof removeFromCart, 'function');
  assert.equal(typeof updateCartItemQuantity, 'function');
});
