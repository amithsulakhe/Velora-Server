import { Delivery } from '../models/Delivery.js';
import { AppError } from '../utils/errors.js';
import { addDays, formatDate } from '../utils/money.js';
import { getProductDetails } from './productService.js';

const CITY_PINS = {
  bangalore: '560001',
  bengaluru: '560001',
  delhi: '110001',
  'new delhi': '110001',
  mumbai: '400001',
  bombay: '400001',
  hyderabad: '500001',
  chennai: '600001',
  madras: '600001',
  kolkata: '700001',
  calcutta: '700001',
  pune: '411001',
  ahmedabad: '380001',
  kochi: '682001',
  cochin: '682001',
  jaipur: '302001',
};

const PREFIXES = {
  560: ['Bengaluru', 'Karnataka', 2, 1],
  110: ['New Delhi', 'Delhi', 3, 1],
  400: ['Mumbai', 'Maharashtra', 3, 1],
  500: ['Hyderabad', 'Telangana', 3, 1],
  600: ['Chennai', 'Tamil Nadu', 3, 1],
  700: ['Kolkata', 'West Bengal', 4, 2],
  411: ['Pune', 'Maharashtra', 3, 1],
  380: ['Ahmedabad', 'Gujarat', 4, 2],
  682: ['Kochi', 'Kerala', 4, 2],
  302: ['Jaipur', 'Rajasthan', 4, 2],
};

export function resolvePincode({ pincode, city } = {}) {
  if (pincode && /^\d{6}$/.test(String(pincode))) return String(pincode);
  if (city) {
    const key = String(city).trim().toLowerCase();
    if (CITY_PINS[key]) return CITY_PINS[key];
  }
  return null;
}

async function zoneFor(pincode) {
  const stored = await Delivery.findOne({ pincode }).lean();
  if (stored) return stored;
  const prefix = PREFIXES[pincode.slice(0, 3)];
  if (prefix) {
    return {
      pincode,
      city: prefix[0],
      state: prefix[1],
      serviceable: true,
      standardDays: prefix[2],
      expressAvailable: true,
      expressDays: prefix[3],
      codAvailable: true,
    };
  }
  if (/^\d{6}$/.test(pincode)) {
    return {
      pincode,
      city: 'your area',
      state: '',
      serviceable: true,
      standardDays: 6,
      expressAvailable: false,
      expressDays: null,
      codAvailable: pincode[0] !== '9',
    };
  }
  return { pincode, serviceable: false, city: '', state: '' };
}

function beforeCutoff() {
  const hour = Number(new Intl.DateTimeFormat('en-GB', {
    hour: 'numeric',
    hourCycle: 'h23',
    timeZone: 'Asia/Kolkata',
  }).format(new Date()));
  return hour < 14;
}

export async function checkDeliveryAvailability({ productId, pincode, city }) {
  const resolved = resolvePincode({ pincode, city });
  if (!resolved) {
    throw new AppError('Share a 6-digit pincode so I can check delivery.', 400, 'PINCODE_REQUIRED');
  }
  const product = await getProductDetails(productId);
  const zone = await zoneFor(resolved);
  if (!zone.serviceable) {
    return {
      available: false,
      productId: product.id,
      productName: product.name,
      pincode: resolved,
      city: zone.city || null,
      canDeliverTomorrow: false,
      message: "That product isn't currently available for delivery to this pincode.",
    };
  }
  if (product.stock <= 0) {
    return {
      available: false,
      productId: product.id,
      productName: product.name,
      pincode: resolved,
      city: zone.city,
      canDeliverTomorrow: false,
      message: `${product.name} is out of stock, so it cannot be delivered right now.`,
    };
  }
  const large = Boolean(product.isLargeItem);
  const expressDays = large ? null : zone.expressDays;
  const expressAvailable = Boolean(zone.expressAvailable && !large && expressDays);
  let days = large ? zone.standardDays + 2 : zone.standardDays;
  let service = 'standard';
  let canDeliverTomorrow = false;
  if (expressAvailable && expressDays <= 1 && beforeCutoff()) {
    days = 1;
    service = 'express';
    canDeliverTomorrow = true;
  } else if (expressAvailable) {
    days = Math.max(expressDays, beforeCutoff() ? expressDays : expressDays + 1);
  }
  const eta = addDays(days);
  return {
    available: true,
    productId: product.id,
    productName: product.name,
    pincode: resolved,
    city: zone.city,
    state: zone.state,
    service,
    days,
    eta,
    etaLabel: formatDate(eta),
    canDeliverTomorrow,
    codAvailable: Boolean(zone.codAvailable),
    expressAvailable,
    message: canDeliverTomorrow
      ? `${product.name} can be delivered to ${zone.city} ${resolved} by tomorrow, ${formatDate(eta)}.`
      : `${product.name} can be delivered to ${zone.city} ${resolved} by ${formatDate(eta)}.`,
  };
}

export async function estimateDeliveryDate(input) {
  return checkDeliveryAvailability(input);
}

export function deliveryFromOrder(order) {
  return {
    orderId: String(order._id),
    orderNumber: order.orderNumber,
    status: order.status,
    trackingId: order.trackingId,
    courier: order.courier,
    estimatedDelivery: order.estimatedDelivery,
    etaLabel: formatDate(order.estimatedDelivery),
    timeline: (order.timeline || []).map((event) => ({
      status: event.status,
      label: event.label,
      note: event.note,
      at: event.at,
    })),
    address: order.shippingAddress,
  };
}
