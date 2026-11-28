function tool(name, description, properties, required = []) {
  return {
    type: 'function',
    name,
    description,
    strict: false,
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties,
      required,
    },
  };
}

const str = (description) => ({ type: 'string', description });
const num = (description) => ({ type: 'number', description });

export const agentTools = [
  tool('searchProducts', 'Search the live catalog. Use for discovery, comparisons, and price or brand filters. Do not use this for policy questions.', {
    query: str('Product words such as "gaming laptop" or "camera phone".'),
    category: str('Category slug: mobiles, laptops, headphones, tvs, smart-watches, shoes, mens-clothing, womens-clothing, home-appliances, accessories.'),
    minPrice: num('Minimum effective price in INR.'),
    maxPrice: num('Maximum effective price in INR.'),
    brand: str('Brand name.'),
    sortBy: str('relevance, price_asc, price_desc, rating, or newest.'),
  }),
  tool('getProductDetails', 'Get the live price, stock, specs, and return window for one product.', {
    productId: str('Product id or slug. Use the current page product when the shopper says "this".'),
  }, ['productId']),
  tool('getProductReviews', 'Read stored reviews for one product.', {
    productId: str('Product id or slug.'),
  }, ['productId']),
  tool('getRelatedProducts', 'Find similar in-stock products in the same category.', {
    productId: str('Product id or slug.'),
  }, ['productId']),
  tool('checkProductAvailability', 'Check whether a product is in stock.', {
    productId: str('Product id or slug.'),
  }, ['productId']),
  tool('getCart', 'Read the authenticated shopper cart and the server-calculated totals.', {}),
  tool('addToCart', 'Add a product to the authenticated shopper cart. Quantity defaults to 1.', {
    productId: str('Product id or slug from a tool result or the current product page.'),
    quantity: num('Whole number from 1 to 10.'),
  }, ['productId']),
  tool('removeFromCart', 'Remove one product from the authenticated shopper cart.', {
    productId: str('Product id or slug currently in the cart.'),
  }, ['productId']),
  tool('updateCartItemQuantity', 'Set a cart line to a new quantity.', {
    productId: str('Product id or slug.'),
    quantity: num('Whole number from 1 to 10.'),
  }, ['productId', 'quantity']),
  tool('clearCart', 'Empty the cart. Only when the shopper clearly asked to remove everything.', {}),
  tool('calculateCartTotal', 'Return the server-calculated cart subtotal, discount, shipping, and total.', {}),
  tool('getOrders', 'List the authenticated shopper orders, newest first.', {}),
  tool('getOrderDetails', 'Get one order that belongs to the authenticated shopper.', {
    orderId: str('Order id from getOrders.'),
  }, ['orderId']),
  tool('trackOrder', 'Read the stored status, courier, and timeline for one of the shopper orders.', {
    orderId: str('Order id. Omit to track the latest order.'),
  }),
  tool('prepareCancelOrder', 'Prepare a cancellation and ask the shopper to confirm. Does not cancel anything.', {
    orderId: str('Order id. Omit to use the latest order.'),
  }),
  tool('cancelOrder', 'Cancel an order only after the shopper explicitly confirmed in a later message.', {
    orderId: str('Order id from prepareCancelOrder.'),
  }),
  tool('getCheckoutSummary', 'Calculate checkout from the live cart, saved address, coupon, and delivery estimate.', {
    paymentMethod: str('UPI, CARD, or COD.'),
    express: { type: 'boolean', description: 'True only if they asked for express shipping.' },
  }),
  tool('applyCoupon', 'Apply a coupon code to the authenticated cart after the server validates it.', {
    couponCode: str('Coupon code such as SAVE10.'),
  }, ['couponCode']),
  tool('removeCoupon', 'Remove the coupon from the authenticated cart.', {}),
  tool('listCoupons', 'List public coupons. This is live store data, not a policy document.', {}),
  tool('calculateShipping', 'Estimate shipping for a pincode from the live cart or one product.', {
    pincode: str('6-digit pincode.'),
    city: str('City name if they did not give a pincode.'),
    express: { type: 'boolean', description: 'Whether to price express delivery.' },
    productId: str('Optional product id. Omit to use the cart.'),
  }),
  tool('prepareOrder', 'Build the order summary and ask the shopper to confirm. Does not place the order or take payment.', {
    paymentMethod: str('UPI, CARD, or COD.'),
    express: { type: 'boolean', description: 'True only if they asked for express shipping.' },
  }),
  tool('placeOrder', 'Place the prepared order after the shopper explicitly confirmed in a later message.', {}),
  tool('checkDeliveryAvailability', 'Check live delivery serviceability and whether tomorrow is possible.', {
    productId: str('Product id or slug. Defaults to the product on the current page.'),
    pincode: str('6-digit pincode.'),
    city: str('City such as Bangalore, if no pincode was given.'),
  }),
  tool('estimateDeliveryDate', 'Return the estimated delivery date for a product and place.', {
    productId: str('Product id or slug.'),
    pincode: str('6-digit pincode.'),
    city: str('City name if no pincode was given.'),
  }),
  tool('getDeliveryStatus', 'Read the stored delivery timeline for one of the shopper orders.', {
    orderId: str('Order id. Omit to use the latest order.'),
  }),
  tool('searchKnowledgeBase', 'Retrieve Velora policy and FAQ passages. Use for returns, refunds, shipping policy, warranty, cancellation policy, exchange, and payment policy. Do not use for live prices or order status.', {
    query: str('What to look up, such as "mobile phone return policy 10 days".'),
  }, ['query']),
  tool('navigateTo', 'Ask the website to open a page. Use when the shopper asks to go somewhere.', {
    path: str('One of / , /products, /product/{slug}, /cart, /checkout, /orders, /orders/{id}, /profile.'),
  }, ['path']),
];

export const TOOL_ACTIVITY = {
  searchProducts: ['Finding products...', (result) => {
    const count = result?.products?.length || 0;
    return count ? `Found ${count} matching product${count === 1 ? '' : 's'}` : 'No matching products';
  }],
  getProductDetails: ['Looking up that product...', () => 'Product details ready'],
  getProductReviews: ['Reading reviews...', () => 'Reviews ready'],
  getRelatedProducts: ['Finding similar products...', () => 'Similar products ready'],
  checkProductAvailability: ['Checking stock...', () => 'Stock checked'],
  getCart: ['Checking your cart...', () => 'Cart found'],
  addToCart: ['Adding it to your cart...', (result) => result?.added?.name ? `Added ${result.added.name}` : 'Added to cart'],
  removeFromCart: ['Removing it from your cart...', (result) => result?.removed?.name ? `Removed ${result.removed.name}` : 'Removed from cart'],
  updateCartItemQuantity: ['Updating the quantity...', () => 'Quantity updated'],
  clearCart: ['Clearing your cart...', () => 'Cart cleared'],
  calculateCartTotal: ['Calculating your total...', () => 'Total ready'],
  getOrders: ['Looking up your orders...', () => 'Orders ready'],
  getOrderDetails: ['Opening that order...', () => 'Order details ready'],
  trackOrder: ['Checking the latest update...', () => 'Tracking ready'],
  getDeliveryStatus: ['Checking delivery status...', () => 'Delivery status ready'],
  prepareCancelOrder: ['Checking whether that order can be cancelled...', () => 'Cancellation needs your confirmation'],
  cancelOrder: ['Cancelling that order...', () => 'Order cancelled'],
  getCheckoutSummary: ['Preparing your checkout summary...', () => 'Checkout summary ready'],
  applyCoupon: ['Applying that coupon...', () => 'Coupon applied'],
  removeCoupon: ['Removing the coupon...', () => 'Coupon removed'],
  listCoupons: ['Checking available coupons...', () => 'Coupons ready'],
  calculateShipping: ['Calculating shipping...', () => 'Shipping estimate ready'],
  prepareOrder: ['Preparing your order...', () => 'Waiting for your confirmation'],
  placeOrder: ['Placing your order...', () => 'Order placed'],
  checkDeliveryAvailability: ['Checking delivery...', () => 'Delivery checked'],
  estimateDeliveryDate: ['Estimating the delivery date...', () => 'Delivery date ready'],
  searchKnowledgeBase: ['Checking our policies...', () => 'Policy information found'],
  navigateTo: ['Opening that page...', () => 'Page ready'],
};

/*
  User-facing step descriptions for the "Thinking" panel.

  These are deterministic strings built from the validated tool arguments and results.
  They describe what the system is doing. They never contain model reasoning, tool names,
  ids, or raw JSON.
*/
const inr = (value) => `₹${Number(value).toLocaleString('en-IN')}`;
const clean = (value, max = 70) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const isNum = (value) => value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value));

const PAGE_NAMES = {
  '/': 'the home page',
  '/products': 'the catalogue',
  '/cart': 'your bag',
  '/checkout': 'checkout',
  '/orders': 'your orders',
  '/profile': 'your profile',
};

const SORT_NAMES = {
  price_asc: 'lowest price first',
  price_desc: 'highest price first',
  rating: 'best rated first',
  newest: 'newest first',
};

export const TOOL_DETAIL = {
  searchProducts: (args) => {
    const parts = [];
    if (args.query) parts.push(`“${clean(args.query)}”`);
    if (args.category) parts.push(clean(args.category).replace(/-/g, ' '));
    if (args.brand) parts.push(clean(args.brand, 40));
    if (isNum(args.minPrice) && isNum(args.maxPrice)) parts.push(`${inr(args.minPrice)} to ${inr(args.maxPrice)}`);
    else if (isNum(args.maxPrice)) parts.push(`under ${inr(args.maxPrice)}`);
    else if (isNum(args.minPrice)) parts.push(`from ${inr(args.minPrice)}`);
    if (SORT_NAMES[args.sortBy]) parts.push(SORT_NAMES[args.sortBy]);
    return parts.length ? parts.join(' · ') : 'Browsing the whole catalogue';
  },
  getProductDetails: () => 'Reading live price, stock, and specifications',
  getProductReviews: () => 'Reading customer reviews',
  getRelatedProducts: () => 'Comparing with similar products',
  checkProductAvailability: () => 'Checking live stock',
  getCart: () => 'Reading the items in your bag',
  addToCart: (args) => (isNum(args.quantity) && Number(args.quantity) > 1
    ? `Checking stock, then adding ${Math.floor(Number(args.quantity))}`
    : 'Checking stock, then adding it'),
  removeFromCart: () => 'Taking it out of your bag',
  updateCartItemQuantity: (args) => (isNum(args.quantity) ? `Setting the quantity to ${Math.floor(Number(args.quantity))}` : 'Changing the quantity'),
  clearCart: () => 'Emptying your bag',
  calculateCartTotal: () => 'Adding up items, discounts, and shipping',
  getOrders: () => 'Reading your recent orders',
  getOrderDetails: () => 'Opening the order',
  trackOrder: () => 'Reading the order timeline',
  getDeliveryStatus: () => 'Reading the delivery timeline',
  prepareCancelOrder: () => 'Checking the cancellation rules for this order',
  cancelOrder: () => 'Cancelling the order you confirmed',
  getCheckoutSummary: () => 'Totals, shipping, and delivery date',
  applyCoupon: (args) => (args.couponCode ? `Validating ${clean(args.couponCode, 24).toUpperCase()}` : 'Validating the coupon'),
  removeCoupon: () => 'Taking the coupon off your bag',
  listCoupons: () => 'Reading the public coupons',
  calculateShipping: (args) => (args.pincode ? `Pincode ${clean(args.pincode, 6)}` : args.city ? clean(args.city, 40) : 'Using your saved address'),
  prepareOrder: () => 'Building the order summary for you to confirm',
  placeOrder: () => 'Placing the order you confirmed',
  checkDeliveryAvailability: (args) => (args.pincode ? `Pincode ${clean(args.pincode, 6)}` : args.city ? clean(args.city, 40) : 'Using your saved address'),
  estimateDeliveryDate: (args) => (args.pincode ? `Pincode ${clean(args.pincode, 6)}` : args.city ? clean(args.city, 40) : 'Using your saved address'),
  searchKnowledgeBase: (args) => (args.query ? `Searching “${clean(args.query, 80)}”` : 'Searching the written policies'),
  navigateTo: (args) => `Going to ${PAGE_NAMES[clean(args.path, 40)] || 'that page'}`,
};

/** Optional second line shown after a step finishes, taken from the tool's real result. */
export const TOOL_OUTCOME_DETAIL = {
  searchProducts: (result) => {
    const names = (result?.products || []).slice(0, 3).map((product) => clean(product.name, 40)).filter(Boolean);
    const more = (result?.products?.length || 0) - names.length;
    return names.length ? `${names.join(', ')}${more > 0 ? ` and ${more} more` : ''}` : null;
  },
  searchKnowledgeBase: (result) => {
    const titles = [...new Set((result?.matches || []).map((match) => clean(match.title, 50)).filter(Boolean))];
    return titles.length ? `Read: ${titles.join(', ')}` : null;
  },
};
