import mongoose from 'mongoose';
import { Category } from '../models/Category.js';
import { Inventory } from '../models/Inventory.js';
import { Product, discountPercentOf } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { logger } from '../utils/logger.js';
import { photosFor, specificationsFor } from './catalog.js';

/*
  Deterministic bulk catalogue generator.

  The same seed always produces the same 5,000 products, so re-running the seed is repeatable.
  Everything is built in memory and written with lean insertMany batches (no per-document validation),
  which keeps a 5,000 product seed to a few seconds even over a network hop to Atlas.
*/

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const between = (rng, min, max) => min + rng() * (max - min);
// Picks from an ascending list near the given tier (0 = entry, 1 = flagship), with some noise.
const byTier = (rng, tier, list) => list[Math.min(list.length - 1, Math.max(0, Math.round(tier * (list.length - 1) + between(rng, -0.7, 0.7))))];
const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const COLOURS = ['Black', 'White', 'Silver', 'Graphite', 'Midnight', 'Starlight', 'Blue', 'Green', 'Red', 'Sand', 'Navy', 'Olive', 'Lavender', 'Copper'];

const CATEGORIES = {
  mobiles: {
    brands: ['Aurora', 'Zenith', 'Nimbus', 'Vertex', 'Lumen', 'Orbit', 'Pulse', 'Quanta', 'Helix', 'Nova'],
    lines: ['X', 'Edge', 'Lite', 'Neo', 'Prime', 'Max', 'Fusion', 'Flex', 'One', 'Note'],
    price: [7999, 119999],
    noun: 'Smartphone',
    build: (rng, tier) => {
      const storage = byTier(rng, tier, ['64GB', '128GB', '256GB', '512GB']);
      const ram = byTier(rng, tier, ['4GB', '6GB', '8GB', '12GB']);
      const quality = byTier(rng, tier, ['Average', 'Good', 'Very good', 'Excellent']);
      const battery = pick(rng, [4500, 5000, 5500, 6000]);
      return {
        title: `${pick(rng, ['5G', '5G', 'Pro', 'Plus', 'SE'])} ${storage}`,
        specs: {
          display: `${between(rng, 6.1, 6.9).toFixed(1)}-inch ${pick(rng, ['AMOLED', 'OLED', 'LCD'])}, ${pick(rng, [90, 120, 144])}Hz`,
          camera: `${byTier(rng, tier, [50, 64, 108, 200])}MP main camera`,
          cameraQuality: quality,
          battery: `${battery} mAh`,
          storage,
          ram,
          os: pick(rng, ['Android 15', 'Android 16']),
        },
        highlights: [`${quality} camera for the price`, `${battery} mAh battery`, `${ram} RAM with ${storage} storage`],
        tags: ['phone', 'android', quality.toLowerCase(), 'camera'],
        large: false,
        warranty: 12,
      };
    },
  },
  laptops: {
    brands: ['Axiom', 'Strata', 'Corvid', 'Brightline', 'Kepler', 'Ironleaf', 'Mosaic', 'Tessera'],
    lines: ['Book', 'Air', 'Pro', 'Studio', 'Gaming', 'Slim', 'Work', 'Creator'],
    price: [28999, 219999],
    noun: 'Laptop',
    build: (rng, tier) => {
      const cpu = byTier(rng, tier, ['Intel Core i3', 'AMD Ryzen 5', 'Intel Core i5', 'AMD Ryzen 7', 'Intel Core i7', 'Apple-class M chip']);
      const ram = byTier(rng, tier, ['8GB', '16GB', '32GB']);
      const storage = byTier(rng, tier, ['256GB SSD', '512GB SSD', '1TB SSD']);
      const gaming = tier > 0.4 && rng() < 0.45;
      return {
        title: `${cpu.split(' ').slice(-2).join(' ')} ${ram}`,
        specs: {
          display: `${pick(rng, ['13.3', '14', '15.6', '16'])}-inch ${pick(rng, ['IPS', 'OLED', '144Hz'])}`,
          processor: cpu,
          ram,
          storage,
          gpu: gaming ? byTier(rng, tier, ['NVIDIA RTX 4050', 'NVIDIA RTX 4060', 'NVIDIA RTX 4070']) : 'Integrated graphics',
          os: pick(rng, ['Windows 11', 'Windows 11', 'Linux']),
          battery: `Up to ${pick(rng, [8, 10, 12, 15, 18])} hours`,
        },
        highlights: [`${cpu} with ${ram} RAM`, `${storage} storage`, gaming ? 'Dedicated graphics for games' : 'Light enough to carry daily'],
        tags: ['laptop', gaming ? 'gaming' : 'work', cpu.toLowerCase().split(' ')[0]],
        large: false,
        warranty: 12,
      };
    },
  },
  headphones: {
    brands: ['Sonic', 'Wavelength', 'Echoline', 'Tonic', 'Resonant', 'Cadence', 'Hushwave'],
    lines: ['Buds', 'Beat', 'Studio', 'Air', 'Bass', 'Quiet', 'Sport'],
    price: [799, 29999],
    noun: 'Headphones',
    build: (rng, tier) => {
      const type = byTier(rng, tier, ['In-ear', 'Neckband', 'True wireless', 'Over-ear']);
      const anc = tier > 0.35 && rng() < 0.7;
      const hours = byTier(rng, tier, [12, 20, 30, 40, 60]);
      return {
        title: `${type}${anc ? ' ANC' : ''}`,
        specs: {
          connectivity: `Bluetooth ${pick(rng, ['5.2', '5.3', '5.4'])}`,
          battery: `Up to ${hours} hours`,
          material: type === 'Over-ear' ? 'Memory foam and plastic' : 'Silicone tips',
        },
        highlights: [anc ? 'Active noise cancellation' : 'Clear, balanced sound', `${hours} hours of playback`, `${type} fit`],
        tags: ['headphones', type.toLowerCase().replace(' ', '-'), anc ? 'anc' : 'wireless'],
        large: false,
        warranty: 12,
      };
    },
  },
  tvs: {
    brands: ['Visio', 'Lumos', 'Panora', 'Clarity', 'Spectra', 'Cinemo'],
    lines: ['Smart', 'Frame', 'Vision', 'Ultra', 'Wide'],
    price: [11999, 189999],
    noun: 'Smart TV',
    build: (rng, tier) => {
      const size = byTier(rng, tier, [32, 43, 50, 55, 65, 75]);
      const panel = byTier(rng, tier, ['LED', 'QLED', 'Mini-LED', 'OLED']);
      return {
        title: `${size}-inch ${panel} 4K`,
        specs: {
          display: `${size}-inch ${panel}, 4K, ${pick(rng, [60, 120])}Hz`,
          os: pick(rng, ['Google TV', 'Fire TV', 'Tizen-style smart OS']),
          connectivity: `${pick(rng, [2, 3, 4])} HDMI, Wi-Fi, Bluetooth`,
          size: `${size} inches`,
        },
        highlights: [`${size}-inch ${panel} panel`, '4K upscaling', 'Built-in streaming apps'],
        tags: ['tv', panel.toLowerCase(), `${size}-inch`],
        large: size >= 55,
        warranty: 24,
      };
    },
  },
  'smart-watches': {
    brands: ['Pulse', 'Tempo', 'Fitform', 'Chrono', 'Stridely', 'Halo'],
    lines: ['Active', 'Fit', 'Ultra', 'Classic', 'Sport'],
    price: [1499, 49999],
    noun: 'Smartwatch',
    build: (rng) => {
      const days = pick(rng, [2, 5, 7, 10, 14]);
      return {
        title: `${pick(rng, [41, 44, 46, 49])}mm`,
        specs: {
          display: `${between(rng, 1.3, 2).toFixed(2)}-inch AMOLED`,
          battery: `Up to ${days} days`,
          connectivity: pick(rng, ['Bluetooth calling', 'Bluetooth', 'LTE and Bluetooth']),
          material: pick(rng, ['Aluminium', 'Steel', 'Polymer']),
        },
        highlights: ['Heart rate and SpO2', `${days}-day battery`, 'Water resistant'],
        tags: ['watch', 'fitness', 'wearable'],
        large: false,
        warranty: 12,
      };
    },
  },
  shoes: {
    brands: ['Strider', 'Paceline', 'Terrafoot', 'Kicksmith', 'Runwell', 'Soleo'],
    lines: ['Run', 'Flex', 'Urban', 'Trail', 'Court', 'Cloud'],
    price: [999, 14999],
    noun: 'Shoes',
    build: (rng) => {
      const type = pick(rng, ['Running', 'Casual', 'Sneakers', 'Trail', 'Training']);
      return {
        title: `${type} Shoes`,
        specs: {
          material: pick(rng, ['Knit mesh', 'Synthetic leather', 'Canvas']),
          size: 'UK 6 to 11',
        },
        highlights: [`${type} fit`, 'Cushioned sole', 'Breathable upper'],
        tags: ['shoes', type.toLowerCase(), 'footwear'],
        large: false,
        warranty: 3,
        returnDays: 14,
      };
    },
  },
  'mens-clothing': {
    brands: ['Northwind', 'Stitchwell', 'Urbanite', 'Loomcraft', 'Tailor & Co', 'Basecamp'],
    lines: ['Everyday', 'Classic', 'Studio', 'Weekend', 'Heritage'],
    price: [399, 5999],
    noun: 'Menswear',
    build: (rng) => {
      const item = pick(rng, ['Shirt', 'T-shirt', 'Jeans', 'Hoodie', 'Chinos', 'Jacket', 'Polo']);
      return {
        title: `${item} for men`,
        specs: {
          material: pick(rng, ['Cotton', 'Cotton blend', 'Linen', 'Denim', 'Fleece']),
          size: 'S to XXL',
        },
        highlights: [`Regular fit ${item.toLowerCase()}`, 'Machine washable', 'Soft on skin'],
        tags: ['clothing', 'men', item.toLowerCase()],
        large: false,
        warranty: 0,
        returnDays: 14,
      };
    },
  },
  'womens-clothing': {
    brands: ['Aarya', 'Zariwala', 'Mirabelle', 'Lotus Lane', 'Silkroad', 'Indigo Thread'],
    lines: ['Festive', 'Daily', 'Studio', 'Bloom', 'Classic'],
    price: [499, 7999],
    noun: 'Womenswear',
    build: (rng) => {
      const item = pick(rng, ['Kurta', 'Dress', 'Top', 'Jeans', 'Palazzo set', 'Saree', 'Jacket']);
      return {
        title: `${item} for women`,
        specs: {
          material: pick(rng, ['Cotton', 'Rayon', 'Georgette', 'Denim', 'Silk blend']),
          size: 'XS to XXL',
        },
        highlights: [`Comfortable ${item.toLowerCase()}`, 'Colour-fast fabric', 'Easy care'],
        tags: ['clothing', 'women', item.toLowerCase().replace(' ', '-')],
        large: false,
        warranty: 0,
        returnDays: 14,
      };
    },
  },
  'home-appliances': {
    brands: ['Homewell', 'Kitchenly', 'Aeroflow', 'Brightcook', 'Purelife', 'Casaline'],
    lines: ['Smart', 'Eco', 'Pro', 'Compact', 'Max'],
    price: [1299, 64999],
    noun: 'Appliance',
    build: (rng) => {
      const item = pick(rng, ['Air fryer', 'Mixer grinder', 'Microwave oven', 'Vacuum cleaner', 'Water purifier', 'Washing machine', 'Refrigerator', 'Induction cooktop']);
      const big = item === 'Washing machine' || item === 'Refrigerator';
      return {
        title: item,
        specs: {
          capacity: pick(rng, ['1.5L', '3.5L', '5L', '7kg', '190L', '250L']),
          energy: `${pick(rng, [3, 4, 5])} star`,
          material: pick(rng, ['Stainless steel', 'Polypropylene', 'Tempered glass']),
        },
        highlights: [`${item} with ${pick(rng, ['quiet', 'fast', 'efficient'])} operation`, 'Energy-efficient motor', 'Easy to clean'],
        tags: ['appliance', 'home', item.toLowerCase().replace(' ', '-')],
        large: big,
        warranty: 24,
      };
    },
  },
  accessories: {
    brands: ['Voltix', 'Gripwell', 'Linkr', 'Pocketbyte', 'Dockly', 'Cableco'],
    lines: ['Go', 'Plus', 'Slim', 'Turbo', 'Mini'],
    price: [199, 11999],
    noun: 'Accessory',
    build: (rng) => {
      const item = pick(rng, ['Fast charger', 'USB-C cable', 'Power bank', 'Phone case', 'Wireless mouse', 'Keyboard', 'Portable SSD', 'Laptop stand']);
      return {
        title: item,
        specs: {
          connectivity: pick(rng, ['USB-C', 'USB-C and USB-A', 'Bluetooth', 'Wi-Fi 6']),
          material: pick(rng, ['Aluminium', 'TPU', 'Braided nylon', 'ABS plastic']),
        },
        highlights: [`${item} that fits everyday use`, 'Certified safe materials', 'Compact and light'],
        tags: ['accessory', item.toLowerCase().replace(' ', '-')],
        large: false,
        warranty: 6,
      };
    },
  },
};

const REVIEW_TEXT = [
  ['Does what it says', 'Matches the listing and arrived packed properly. No surprises.'],
  ['Good value', 'Worth the price. Build and finish are better than I expected.'],
  ['Solid, with one caveat', 'I would have liked a longer return window, but the product itself is as described.'],
  ['Happy with it', 'Setup was easy and it has worked well for the first few weeks.'],
  ['Fine for the money', 'Not the best in its class, but a sensible pick at this price.'],
];
const AUTHORS = ['Aarav Shah', 'Meera Iyer', 'Rohan Patel', 'Sara D\'souza', 'Imran Qureshi', 'Neha Varma', 'Kabir Lal', 'Ananya Rao'];

const chunk = (list, size) => {
  const out = [];
  for (let index = 0; index < list.length; index += size) out.push(list.slice(index, index + size));
  return out;
};

export function buildBulkCatalog(count, categoryIds, seed = 20260101) {
  const rng = mulberry32(seed);
  const slugs = Object.keys(CATEGORIES);
  const now = Date.now();
  const products = [];
  const reviews = [];
  const inventory = [];

  for (let index = 0; index < count; index += 1) {
    const categorySlug = slugs[index % slugs.length];
    const definition = CATEGORIES[categorySlug];
    // One draw decides both price and spec level, so a 32GB flagship laptop is not priced like an entry one.
    const tier = rng();
    const detail = definition.build(rng, tier);
    const brand = pick(rng, definition.brands);
    const model = `${pick(rng, definition.lines)} ${Math.floor(between(rng, 1, 99))}`;
    const name = `${brand} ${model} ${detail.title}`;
    const colour = pick(rng, COLOURS);

    const base = Math.exp(Math.log(definition.price[0]) + tier * (Math.log(definition.price[1]) - Math.log(definition.price[0])));
    const price = Math.max(99, Math.round(base / 100) * 100 - 1);
    const discounted = rng() < 0.72;
    const discountPrice = discounted ? Math.max(49, Math.round((price * between(rng, 0.78, 0.97)) / 10) * 10 - 1) : null;
    const effectivePrice = discountPrice && discountPrice < price ? discountPrice : price;

    const stock = rng() < 0.04 ? 0 : Math.floor(between(rng, 3, 80));
    const _id = new mongoose.Types.ObjectId();
    const createdAt = new Date(now - Math.floor(rng() * 365 * 24 * 60 * 60 * 1000));

    const reviewRows = [0, 1].map((slot) => {
      const [title, body] = pick(rng, REVIEW_TEXT);
      return {
        product: _id,
        user: null,
        authorName: AUTHORS[(index + slot) % AUTHORS.length],
        rating: rng() < 0.7 ? 5 : rng() < 0.7 ? 4 : 3,
        title,
        body,
        createdAt,
        updatedAt: createdAt,
      };
    });
    const rating = Math.round((reviewRows.reduce((sum, row) => sum + row.rating, 0) / reviewRows.length) * 10) / 10;

    const slug = `${slugify(`${brand} ${model} ${detail.title}`)}-${index.toString(36)}`;
    const seedLike = { ...detail.specs, colour };
    products.push({
      _id,
      name,
      slug,
      description: `${name} from ${brand}. ${detail.highlights.join('. ')}. Sold by Velora with the warranty and return window shown on this page.`,
      brand,
      category: categoryIds[categorySlug],
      categorySlug,
      price,
      discountPrice,
      effectivePrice,
      discountPercent: discountPercentOf(price, effectivePrice),
      images: photosFor(categorySlug, index),
      rating,
      reviewCount: reviewRows.length,
      specifications: specificationsFor(seedLike),
      highlights: detail.highlights,
      stock,
      available: stock > 0,
      tags: [...new Set([...detail.tags, brand.toLowerCase()])],
      warrantyMonths: detail.warranty,
      returnWindowDays: detail.returnDays || 7,
      isLargeItem: detail.large,
      generated: true,
      createdAt,
      updatedAt: createdAt,
    });
    reviews.push(...reviewRows);
    inventory.push({ product: _id, sku: `VB-${index.toString(36).toUpperCase()}`.slice(0, 40), quantity: stock, warehouse: 'BLR-1', reserved: 0, createdAt, updatedAt: createdAt });
  }
  return { products, reviews, inventory };
}

/** Removes previously generated products (and their reviews and inventory), then inserts a fresh set. */
export async function seedBulkProducts(count = 5000) {
  if (!count || count < 1) return { inserted: 0 };
  const started = Date.now();
  const categories = await Category.find().lean();
  const categoryIds = Object.fromEntries(categories.map((category) => [category.slug, category._id]));
  if (!Object.keys(categoryIds).length) throw new Error('Seed categories first. Run the full seed once.');

  const previous = await Product.find({ generated: true }, { _id: 1 }).lean();
  if (previous.length) {
    const ids = previous.map((row) => row._id);
    for (const batch of chunk(ids, 2000)) {
      await Promise.all([
        Product.deleteMany({ _id: { $in: batch } }),
        Review.deleteMany({ product: { $in: batch } }),
        Inventory.deleteMany({ product: { $in: batch } }),
      ]);
    }
  }

  const { products, reviews, inventory } = buildBulkCatalog(count, categoryIds);
  const opts = { ordered: false, lean: true };
  for (const batch of chunk(products, 1000)) await Product.insertMany(batch, opts);
  for (const batch of chunk(reviews, 2000)) await Review.insertMany(batch, opts);
  for (const batch of chunk(inventory, 2000)) await Inventory.insertMany(batch, opts);

  // Make sure the original hand-written products carry the stored discount percent too.
  await Product.updateMany({ generated: { $ne: true } }, [{
    $set: {
      discountPercent: {
        $cond: [
          { $and: [{ $gt: ['$price', 0] }, { $lt: ['$effectivePrice', '$price'] }] },
          { $round: [{ $multiply: [{ $divide: [{ $subtract: ['$price', '$effectivePrice'] }, '$price'] }, 100] }, 0] },
          0,
        ],
      },
    },
  }]);

  logger.info('seed.bulk', { products: products.length, reviews: reviews.length, ms: Date.now() - started });
  return { inserted: products.length };
}
