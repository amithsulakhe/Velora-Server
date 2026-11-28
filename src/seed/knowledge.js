export const knowledgeSeeds = [
  {
    slug: 'return-policy',
    title: 'Return Policy',
    category: 'returns',
    tags: ['return', 'returns', 'window', 'phone', 'laptop', 'clothing'],
    content: `Velora return windows are counted from the delivery date on the order, not the order date.

Mobile phones, including iPhone, Samsung, Google Pixel, OnePlus, Xiaomi, Nothing, and Motorola: 7 days. A phone can be returned within 7 days of delivery if it is unused, in its original box, with the cable and all accessories, and without physical damage. A defective phone can be replaced inside those same 7 days. A request made after 7 days, including a request after 10 days, is outside the return window. After 7 days Velora does not take the phone back for a refund or exchange. Covered hardware faults then follow the manufacturer warranty, which is repair, not an automatic refund.

Laptops, headphones, earbuds, televisions, smart watches, and accessories: 7 days from delivery. Items must be unused or, if defective, reported with the original packaging.

Shoes and clothing: 14 days from delivery. Fashion items must be unworn, unwashed, and returned with tags attached. Innerwear is not returnable once the hygiene seal is open.

Large appliances such as refrigerators and washing machines: 7 days. A technician may inspect the unit before pickup is approved.

Opened software, personalised items, and products marked non-returnable on the product page cannot be returned. If a return is approved, Velora schedules a pickup. Refunds are not issued before pickup quality check, except when the policy on refunds says otherwise.`,
  },
  {
    slug: 'refund-policy',
    title: 'Refund Policy',
    category: 'refunds',
    tags: ['refund', 'money', 'upi', 'cod'],
    content: `A refund is issued only after an approved return passes the pickup quality check, or after a cancellation that is allowed under the cancellation policy.

UPI and card payments are refunded to the original method. In this store those payments are simulated, so the refund is recorded on the order and no real money movement occurs. The recorded refund is marked within 5 to 7 business days of a successful quality check.

Cash on delivery orders are refunded to the shopper's saved UPI id after they share it with support, or as store credit if they prefer. Velora does not send cash by courier.

Shipping fees are refunded when Velora cancelled the order or the item arrived damaged. Shipping fees are not refunded when the shopper changes their mind and the original shipping fee was charged.

If the quality check fails because the item is used, damaged by the shopper, or missing parts, the refund is declined and the item is sent back.`,
  },
  {
    slug: 'cancellation-policy',
    title: 'Cancellation Policy',
    category: 'cancellation',
    tags: ['cancel', 'cancellation', 'order'],
    content: `An order can be cancelled while its status is placed, confirmed, or packed, and before it is handed to the courier.

Once the status is shipped, out for delivery, or delivered, Velora cannot cancel it. The shopper can refuse a shipped package at the door, or use the return policy after delivery if the item is eligible.

Cancellation is free. Stock is returned to inventory when the cancellation succeeds. A simulated payment that was marked paid is marked for refund. Cash on delivery orders that are cancelled before shipping have nothing to refund.

The shopper must confirm a cancellation. Velora does not cancel an order only because someone asked about the policy.`,
  },
  {
    slug: 'shipping-policy',
    title: 'Shipping Policy',
    category: 'shipping',
    tags: ['shipping', 'delivery', 'express', 'pincode'],
    content: `Standard shipping is free on orders of ₹999 or more. Orders below ₹999 pay ₹79 for standard shipping.

Express shipping, where the pincode and the product allow it, costs ₹149. Express is not available for large appliances or televisions. In Bengaluru, Delhi, Mumbai, Hyderabad, Chennai, and Pune, in-stock small items ordered before 2:00 pm India time can arrive the next day. After 2:00 pm, next-day delivery moves out by one day. Kolkata, Ahmedabad, and Kochi express service is typically two days, not next day.

Other serviceable pincodes take about 6 standard days and do not have express delivery. Pincode 999999 is not serviceable.

Delivery dates shown in the product page, cart, and order timeline come from Velora's delivery records. A chat estimate is not a promise unless a delivery tool returned it.

Velora ships from the Bengaluru warehouse. Installation for large appliances is scheduled after delivery and is not the same as the delivery date.`,
  },
  {
    slug: 'warranty-policy',
    title: 'Warranty Policy',
    category: 'warranty',
    tags: ['warranty', 'repair', 'phone', 'laptop'],
    content: `Each product page lists the warranty in months. That number is the manufacturer warranty Velora honours for claims.

Mobile phones and laptops include 12 months of manufacturer warranty unless the product page says otherwise. Warranty covers manufacturing defects. It does not cover cracks, liquid damage, unauthorised repairs, or lost accessories.

Headphones follow the months listed on the product, usually 12. Fashion has no manufacturer warranty. Shoes follow the months on the product page, usually 3 or 6, for manufacturing defects only, not for worn-out soles.

Smart watches: Apple and Samsung follow the months on the page. Garmin Venu 3 includes 24 months.

Large appliances: refrigerators include 12 months on the product and compressors may require a brand service visit. Samsung washers include 24 months. Prestige cookers include 60 months. Havells fans include 24 months.

A warranty claim is not a return. After the return window, Velora helps raise a brand repair. The shopper should keep the invoice, which is the order number.`,
  },
  {
    slug: 'payment-policy',
    title: 'Payment Policy',
    category: 'payments',
    tags: ['payment', 'upi', 'card', 'cod', 'simulated'],
    content: `Velora accepts three checkout methods: UPI, card, and cash on delivery.

Cash on delivery is available only on orders of ₹50,000 or less, and only when the pincode allows COD. The delivery record says whether COD is available.

Card and UPI in this version of Velora are simulated. The payment service records a successful test payment and a reference that starts with sim_. No real charge is made and card numbers are never collected or stored. A real payment provider can replace the payment service later without changing the order flow.

An order paid by simulated UPI or card is marked paid. A cash on delivery order is marked cod pending until delivery. The order total the shopper confirms is the amount recorded. Velora does not change the total after confirmation unless the shopper is asked to confirm again because a price changed.`,
  },
  {
    slug: 'exchange-policy',
    title: 'Exchange Policy',
    category: 'exchange',
    tags: ['exchange', 'size', 'clothing', 'shoes'],
    content: `Size exchanges are available for clothing and shoes during the return window: 14 days from delivery. The item must be unworn and tagged. One exchange is allowed per item. If the new size is out of stock, Velora offers a return instead, subject to the return rules.

Electronics, including phones, laptops, headphones, and watches, are not exchanged for a different model. A defective unit inside the 7-day window is replaced with the same model when stock exists, or refunded if it does not.

Exchange shipping is free when the reason is a size that does not fit and the request is inside the window. Exchanges are not available after the window closes.`,
  },
  {
    slug: 'mobile-phone-faq',
    title: 'Mobile Phone FAQ',
    category: 'faq',
    tags: ['phone', 'mobile', 'iphone', 'return', 'camera'],
    content: `Phone prices, stock, and camera descriptions on Velora always come from the product record, not from this FAQ.

Returns: phones have a 7-day return window from delivery. Day 10 is too late for a return or a refund. Warranty repair may still apply after that for covered defects.

Delivery: a phone is a small item. If it is in stock and the pincode has next-day express, it can arrive tomorrow when the order is placed before 2:00 pm India time. The delivery tool is the source of a specific date.

Warranty: most phones include 12 months of manufacturer warranty. Physical damage is excluded.

COD: phones can be cash on delivery only when the order total is ₹50,000 or less and the pincode allows COD. Expensive flagships often exceed the COD limit.

Camera: compare the Camera quality field on each product. Excellent is the highest rating Velora publishes. Pixel 9a is positioned as an excellent camera under ₹40,000. Flagship iPhones and the Pixel 10 are also marked excellent and cost more.`,
  },
  {
    slug: 'laptop-faq',
    title: 'Laptop FAQ',
    category: 'faq',
    tags: ['laptop', 'gaming', 'warranty', 'return'],
    content: `Laptop prices, graphics chips, RAM, and stock come from the product record.

Returns: laptops follow the 7-day return window. They must be in original condition. After 7 days, use the 12-month warranty for covered faults.

Gaming: a laptop tagged gaming is the right filter for game play. Graphics, RAM, and display refresh rate are on the specifications. A higher price does not always mean it is the one under a stated budget. Use the live price filter.

Delivery: laptops are small enough for express delivery where the pincode offers it. They are not large appliances.

Warranty: 12 months manufacturer warranty unless the product page states another period. Battery wear from normal use is not a defect.`,
  },
  {
    slug: 'coupon-faq',
    title: 'Coupon FAQ',
    category: 'faq',
    tags: ['coupon', 'save10', 'discount'],
    content: `Coupons are validated by the store, not by this article. The live coupons are SAVE10, WELCOME500, and FLAT1000 when they are active.

SAVE10 takes 10 percent off, up to a maximum discount of ₹5,000, on a merchandise subtotal of at least ₹999.

WELCOME500 takes ₹500 off when the subtotal is at least ₹2,999.

FLAT1000 takes ₹1,000 off when the subtotal is at least ₹9,999.

Only one coupon can be on a cart. A coupon applies to the merchandise subtotal before shipping. Shipping is not discounted. If the cart falls below the minimum after an item is removed, the coupon stops applying and the cart shows a warning. Expired or unknown codes are rejected.`,
  },
];
