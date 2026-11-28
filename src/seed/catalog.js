const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=80`;

export const categorySeeds = [
  ['Mobiles', 'mobiles', 'Phones for calls, cameras, and everything in between.'],
  ['Laptops', 'laptops', 'Work machines and gaming laptops.'],
  ['Headphones', 'headphones', 'Over-ear and in-ear listening.'],
  ['TVs', 'tvs', 'Screens for film night and sport.'],
  ['Smart Watches', 'smart-watches', 'Watches and fitness bands.'],
  ['Shoes', 'shoes', 'Everyday shoes and trainers.'],
  ['Men\'s Clothing', 'mens-clothing', 'Shirts, jeans, and layers.'],
  ['Women\'s Clothing', 'womens-clothing', 'Kurtas, dresses, and denim.'],
  ['Home Appliances', 'home-appliances', 'Kitchen and home essentials.'],
  ['Accessories', 'accessories', 'Chargers, audio, and add-ons.'],
];

const photos = {
  mobiles: [img('photo-1511707171634-5f897ff02aa9'), img('photo-1510557880182-3d4d3cba35a5'), img('photo-1592899677977-9c10ca588bbd'), img('photo-1601784551446-20c9e07cdbdb')],
  laptops: [img('photo-1517336714731-489689fd1ca8'), img('photo-1496181133206-80ce9b88a853'), img('photo-1525547719571-a2d4ac8945e2'), img('photo-1593642632823-8f785ba67e45')],
  headphones: [img('photo-1505740420928-5e560c06d30e'), img('photo-1484704849700-f032a568e944'), img('photo-1546435770-a3e426bf472b'), img('photo-1583394838336-acd977736f90')],
  tvs: [img('photo-1593359677879-a4bb92f829d1'), img('photo-1461151304266-ffa3c2f1c1c0'), img('photo-1571415060716-baff5f717c37'), img('photo-1593784991095-a205069470b6')],
  'smart-watches': [img('photo-1523275335684-37898b6baf30'), img('photo-1524805444758-089113d48a6d'), img('photo-1434493789847-2f02dc6ca35d'), img('photo-1508685096489-7aacd43bd3b1')],
  shoes: [img('photo-1542291026-7eec264c27ff'), img('photo-1549298916-b41d501d3772'), img('photo-1460353581641-37baddab0fa2'), img('photo-1606107557195-0e29a4b5b4aa')],
  'mens-clothing': [img('photo-1521572163474-6864f9cf17ab'), img('photo-1594938291221-94f18cbb5660'), img('photo-1617137968427-85924c800a22'), img('photo-1490114538077-0a7f8cb49891')],
  'womens-clothing': [img('photo-1515372039744-b8f02a3ae446'), img('photo-1496747611176-843222e1e57c'), img('photo-1483985988355-763728e1935b'), img('photo-1469334031218-e382a71b716b')],
  'home-appliances': [img('photo-1571175443880-49e1d25b2bc5'), img('photo-1556911220-bff31c812dba'), img('photo-1584568694244-14fbdf83d4c0'), img('photo-1556909114-f6e7ad7d3136')],
  accessories: [img('photo-1583394838336-acd977736f90'), img('photo-1625842268584-8f3296236761'), img('photo-1609091839311-d5365f9ff1c5'), img('photo-1587829741301-dc798b83add3')],
};

function item(data) {
  return {
    stock: 12,
    warrantyMonths: 12,
    returnWindowDays: 7,
    large: false,
    ...data,
  };
}

export const productSeeds = [
  item({ name: 'Apple iPhone 17', slug: 'iphone-17', brand: 'Apple', category: 'mobiles', price: 89900, discountPrice: 84900, tags: ['phone', 'apple', 'camera', 'flagship'], highlights: ['6.3-inch 120Hz OLED', 'Excellent low-light camera', 'All-day battery'], display: '6.3-inch OLED, 120Hz', camera: '48MP Fusion camera', cameraQuality: 'Excellent', battery: 'Up to 22 hours video', storage: '256GB', os: 'iOS 19', colour: 'Black' }),
  item({ name: 'Apple iPhone 17 Pro', slug: 'iphone-17-pro', brand: 'Apple', category: 'mobiles', price: 139900, discountPrice: 134900, tags: ['phone', 'apple', 'camera', 'flagship'], highlights: ['Pro camera system', 'Titanium frame', 'Fast charging'], display: '6.3-inch Pro OLED', camera: '48MP main, 48MP ultrawide, 5x telephoto', cameraQuality: 'Excellent', battery: 'Up to 27 hours video', storage: '256GB', os: 'iOS 19', colour: 'Natural' }),
  item({ name: 'Samsung Galaxy S26', slug: 'samsung-galaxy-s26', brand: 'Samsung', category: 'mobiles', price: 74999, discountPrice: 69990, tags: ['phone', 'samsung', 'camera', 'android'], highlights: ['Bright AMOLED display', 'Very good night camera', '7 years of updates'], display: '6.2-inch AMOLED, 120Hz', camera: '50MP main with OIS', cameraQuality: 'Very good', battery: '4000 mAh', storage: '256GB', os: 'Android 16', colour: 'Navy' }),
  item({ name: 'Samsung Galaxy S26 Ultra', slug: 'samsung-galaxy-s26-ultra', brand: 'Samsung', category: 'mobiles', price: 129999, discountPrice: 119999, tags: ['phone', 'samsung', 'camera', 'flagship'], highlights: ['S Pen included', 'Excellent zoom camera', 'Large battery'], display: '6.9-inch AMOLED', camera: '200MP main, 5x optical zoom', cameraQuality: 'Excellent', battery: '5000 mAh', storage: '256GB', os: 'Android 16', colour: 'Titanium grey' }),
  item({ name: 'Samsung Galaxy M35', slug: 'samsung-galaxy-m35', brand: 'Samsung', category: 'mobiles', price: 22999, discountPrice: 18999, tags: ['phone', 'samsung', 'budget'], highlights: ['6000 mAh battery', 'AMOLED screen', 'Four years of security updates'], display: '6.6-inch AMOLED', camera: '50MP main camera', cameraQuality: 'Average', battery: '6000 mAh', storage: '128GB', os: 'Android 15', colour: 'Thunder grey' }),
  item({ name: 'OnePlus 14', slug: 'oneplus-14', brand: 'OnePlus', category: 'mobiles', price: 69999, discountPrice: 64999, tags: ['phone', 'oneplus', 'camera', 'android'], highlights: ['Very bright display', 'Fast charging', 'Clean software'], display: '6.7-inch AMOLED, 120Hz', camera: '50MP Hasselblad-tuned main', cameraQuality: 'Very good', battery: '5500 mAh', storage: '256GB', os: 'Android 16', colour: 'Black' }),
  item({ name: 'OnePlus Nord CE 5', slug: 'oneplus-nord-ce-5', brand: 'OnePlus', category: 'mobiles', price: 27999, discountPrice: 24999, tags: ['phone', 'oneplus', 'camera'], highlights: ['Light for the price', 'Good daylight camera', '80W charging'], display: '6.7-inch AMOLED', camera: '50MP main camera', cameraQuality: 'Good', battery: '5000 mAh', storage: '128GB', os: 'Android 15', colour: 'Marble' }),
  item({ name: 'Google Pixel 10', slug: 'pixel-10', brand: 'Google', category: 'mobiles', price: 84999, discountPrice: 79999, tags: ['phone', 'google', 'camera'], highlights: ['Best-in-class processing', 'Clean Android', 'Excellent portraits'], display: '6.3-inch OLED, 120Hz', camera: '50MP main with computational zoom', cameraQuality: 'Excellent', battery: '4700 mAh', storage: '256GB', os: 'Android 16', colour: 'Porcelain' }),
  item({ name: 'Google Pixel 9a', slug: 'pixel-9a', brand: 'Google', category: 'mobiles', price: 44999, discountPrice: 39999, tags: ['phone', 'google', 'camera', 'parents'], highlights: ['Excellent camera under ₹40,000', 'Seven years of updates', 'Simple, readable software'], display: '6.1-inch OLED', camera: '48MP main, strong night mode', cameraQuality: 'Excellent', battery: '30 hour battery life', storage: '128GB', os: 'Android 16', colour: 'Sage' }),
  item({ name: 'Xiaomi 15', slug: 'xiaomi-15', brand: 'Xiaomi', category: 'mobiles', price: 59999, discountPrice: 54999, tags: ['phone', 'xiaomi', 'camera'], highlights: ['Leica-tuned colour', 'Compact flagship', 'Fast charging'], display: '6.3-inch AMOLED', camera: '50MP Leica main', cameraQuality: 'Very good', battery: '4800 mAh', storage: '256GB', os: 'Android 15', colour: 'Green' }),
  item({ name: 'Nothing Phone (3)', slug: 'nothing-phone-3', brand: 'Nothing', category: 'mobiles', price: 41999, discountPrice: 37999, tags: ['phone', 'nothing', 'camera'], highlights: ['Glyph lights', 'Very good main camera', 'Clean interface'], display: '6.5-inch OLED, 120Hz', camera: '50MP main with OIS', cameraQuality: 'Very good', battery: '5000 mAh', storage: '256GB', os: 'Android 16', colour: 'White' }),
  item({ name: 'Motorola Edge 60', slug: 'motorola-edge-60', brand: 'Motorola', category: 'mobiles', price: 34999, discountPrice: 29999, tags: ['phone', 'motorola', 'camera'], highlights: ['Stock-like Android', 'Curved OLED', 'Good daylight photos'], display: '6.7-inch pOLED', camera: '50MP main camera', cameraQuality: 'Good', battery: '5000 mAh', storage: '256GB', os: 'Android 15', colour: 'Forest' }),

  item({ name: 'Apple MacBook Air 13 M4', slug: 'macbook-air-m4', brand: 'Apple', category: 'laptops', price: 109900, discountPrice: 99900, tags: ['laptop', 'apple', 'work'], highlights: ['Fanless and quiet', '18-hour battery', 'Light enough for class'], display: '13.6-inch Liquid Retina', processor: 'Apple M4', ram: '16GB', storage: '256GB SSD', battery: 'Up to 18 hours', os: 'macOS', colour: 'Silver' }),
  item({ name: 'Apple MacBook Pro 14', slug: 'macbook-pro-14', brand: 'Apple', category: 'laptops', price: 179900, discountPrice: 169900, tags: ['laptop', 'apple', 'creator'], highlights: ['Mini-LED display', 'Strong video export', 'Long battery'], display: '14.2-inch Liquid Retina XDR', processor: 'Apple M4 Pro', ram: '24GB', storage: '512GB SSD', battery: 'Up to 17 hours', os: 'macOS', colour: 'Space black' }),
  item({ name: 'Dell XPS 14', slug: 'dell-xps-14', brand: 'Dell', category: 'laptops', price: 149990, discountPrice: 139990, tags: ['laptop', 'dell', 'work'], highlights: ['OLED option feel', 'Compact chassis', 'Good keyboard'], display: '14.5-inch OLED touch', processor: 'Intel Core Ultra 7', ram: '16GB', storage: '512GB SSD', os: 'Windows 11', colour: 'Graphite' }),
  item({ name: 'HP Victus 16', slug: 'hp-victus-16', brand: 'HP', category: 'laptops', price: 84990, discountPrice: 68990, tags: ['laptop', 'gaming', 'hp'], highlights: ['Plays current games at 1080p', '144Hz display', 'Upgradeable RAM'], display: '16.1-inch 144Hz', processor: 'AMD Ryzen 7 8845HS', ram: '16GB', storage: '512GB SSD', gpu: 'NVIDIA RTX 4050', os: 'Windows 11', colour: 'Mica silver' }),
  item({ name: 'ASUS ROG Strix G16', slug: 'asus-rog-strix-g16', brand: 'ASUS', category: 'laptops', price: 124990, discountPrice: 114990, tags: ['laptop', 'gaming', 'asus'], highlights: ['High-refresh display', 'Strong cooling', 'Per-key RGB'], display: '16-inch 165Hz', processor: 'Intel Core i7', ram: '16GB', storage: '1TB SSD', gpu: 'NVIDIA RTX 4060', os: 'Windows 11', colour: 'Eclipse grey' }),
  item({ name: 'ASUS TUF Gaming A15', slug: 'asus-tuf-a15', brand: 'ASUS', category: 'laptops', price: 89990, discountPrice: 79990, tags: ['laptop', 'gaming', 'asus'], highlights: ['Military-grade chassis', '1080p gaming', 'Good thermals for the price'], display: '15.6-inch 144Hz', processor: 'AMD Ryzen 7', ram: '16GB', storage: '512GB SSD', gpu: 'NVIDIA RTX 4050', os: 'Windows 11', colour: 'Graphite' }),
  item({ name: 'Lenovo LOQ 15', slug: 'lenovo-loq-15', brand: 'Lenovo', category: 'laptops', price: 82990, discountPrice: 74990, tags: ['laptop', 'gaming', 'lenovo'], highlights: ['Balanced 1080p gaming', 'Comfortable keyboard', 'Quiet for a gaming laptop'], display: '15.6-inch 144Hz', processor: 'Intel Core i5', ram: '16GB', storage: '512GB SSD', gpu: 'NVIDIA RTX 4050', os: 'Windows 11', colour: 'Luna grey' }),
  item({ name: 'Acer Nitro V 15', slug: 'acer-nitro-v-15', brand: 'Acer', category: 'laptops', price: 69990, discountPrice: 62990, tags: ['laptop', 'gaming', 'acer'], highlights: ['Lowest-priced RTX gaming pick', '144Hz screen', 'Easy to carry for a 15-inch'], display: '15.6-inch 144Hz', processor: 'Intel Core i5', ram: '16GB', storage: '512GB SSD', gpu: 'NVIDIA RTX 4050', os: 'Windows 11', colour: 'Black' }),
  item({ name: 'Lenovo Yoga Slim 7', slug: 'lenovo-yoga-slim-7', brand: 'Lenovo', category: 'laptops', price: 96990, discountPrice: 89990, tags: ['laptop', 'lenovo', 'work'], highlights: ['OLED display', 'Light metal body', 'All-day lectures'], display: '14-inch OLED', processor: 'Intel Core Ultra 5', ram: '16GB', storage: '512GB SSD', battery: 'Up to 14 hours', os: 'Windows 11', colour: 'Tidal teal' }),

  item({ name: 'Sony WH-1000XM6', slug: 'sony-wh-1000xm6', brand: 'Sony', category: 'headphones', price: 34990, discountPrice: 29990, tags: ['headphones', 'sony', 'anc'], highlights: ['Class-leading noise cancelling', '30-hour battery', 'Multipoint Bluetooth'], battery: '30 hours', colour: 'Black', connectivity: 'Bluetooth 5.3' }),
  item({ name: 'Sony WF-1000XM5', slug: 'sony-wf-1000xm5', brand: 'Sony', category: 'headphones', price: 24990, discountPrice: 19990, tags: ['headphones', 'sony', 'earbuds', 'anc'], highlights: ['Pocketable noise cancelling', 'Clear calls', 'Compact case'], battery: '8 hours, 24 with case', colour: 'Black', connectivity: 'Bluetooth 5.3' }),
  item({ name: 'Apple AirPods Pro 3', slug: 'airpods-pro-3', brand: 'Apple', category: 'headphones', price: 26900, discountPrice: 24900, tags: ['headphones', 'apple', 'earbuds', 'anc'], highlights: ['Strong ANC', 'Hearing health features', 'MagSafe case'], battery: '6 hours, 30 with case', colour: 'White', connectivity: 'Bluetooth' }),
  item({ name: 'boAt Airdopes 181', slug: 'boat-airdopes-181', brand: 'boAt', category: 'headphones', price: 1999, discountPrice: 1299, tags: ['headphones', 'boat', 'earbuds'], highlights: ['Low-latency mode', 'IPX4 splash resistance', 'Everyday earbuds'], battery: '6 hours, 30 with case', colour: 'Black', connectivity: 'Bluetooth 5.3' }),
  item({ name: 'JBL Tune 770NC', slug: 'jbl-tune-770nc', brand: 'JBL', category: 'headphones', price: 7999, discountPrice: 4999, tags: ['headphones', 'jbl', 'anc'], highlights: ['Bass-forward sound', '44-hour battery', 'Foldable'], battery: '44 hours', colour: 'Blue', connectivity: 'Bluetooth 5.3' }),
  item({ name: 'Samsung Galaxy Buds 3 Pro', slug: 'galaxy-buds-3-pro', brand: 'Samsung', category: 'headphones', price: 18999, discountPrice: 15999, tags: ['headphones', 'samsung', 'earbuds', 'anc'], highlights: ['Crisp voice calls', 'ANC for commuting', 'Comfortable fit'], battery: '7 hours, 26 with case', colour: 'White', connectivity: 'Bluetooth 5.4' }),

  item({ name: 'Samsung 55" QLED 4K TV', slug: 'samsung-55-qled', brand: 'Samsung', category: 'tvs', price: 72990, discountPrice: 62990, large: true, tags: ['tv', 'samsung', '4k'], highlights: ['Quantum Dot colour', '4K at 120Hz for sport', 'Four HDMI ports'], display: '55-inch QLED 4K', os: 'Tizen', colour: 'Black' }),
  item({ name: 'LG 55" OLED evo TV', slug: 'lg-55-oled', brand: 'LG', category: 'tvs', price: 124990, discountPrice: 109990, large: true, tags: ['tv', 'lg', 'oled'], highlights: ['Perfect blacks', 'Filmmaker mode', 'Four HDMI 2.1 ports'], display: '55-inch OLED 4K', os: 'webOS', colour: 'Black' }),
  item({ name: 'Sony Bravia 43" 4K TV', slug: 'sony-bravia-43', brand: 'Sony', category: 'tvs', price: 52990, discountPrice: 44990, large: true, tags: ['tv', 'sony', '4k'], highlights: ['XR processing', 'Google TV', 'Good for a medium room'], display: '43-inch 4K LED', os: 'Google TV', colour: 'Black' }),
  item({ name: 'Xiaomi 43" 4K TV', slug: 'xiaomi-43-4k', brand: 'Xiaomi', category: 'tvs', price: 32999, discountPrice: 26999, large: true, tags: ['tv', 'xiaomi', '4k'], highlights: ['PatchWall and Google apps', 'Dolby Audio', 'Affordable 4K'], display: '43-inch 4K LED', os: 'Google TV', colour: 'Black' }),
  item({ name: 'Samsung 50" Crystal 4K TV', slug: 'samsung-50-crystal', brand: 'Samsung', category: 'tvs', price: 49990, discountPrice: 41990, large: true, tags: ['tv', 'samsung', '4k'], highlights: ['Crystal processor', 'SolarCell remote', 'Bright enough for daytime'], display: '50-inch Crystal UHD', os: 'Tizen', colour: 'Black' }),

  item({ name: 'Apple Watch Series 11', slug: 'apple-watch-series-11', brand: 'Apple', category: 'smart-watches', price: 49900, discountPrice: 45900, tags: ['watch', 'apple', 'fitness'], highlights: ['ECG and sleep apnea alerts', 'Bright always-on display', 'Fast charging'], display: 'Always-on Retina', battery: 'Up to 18 hours', colour: 'Midnight', size: '42mm' }),
  item({ name: 'Samsung Galaxy Watch 8', slug: 'galaxy-watch-8', brand: 'Samsung', category: 'smart-watches', price: 36999, discountPrice: 32999, tags: ['watch', 'samsung', 'fitness'], highlights: ['Body composition', 'Sapphire glass', 'Wear OS apps'], display: 'Super AMOLED', battery: 'Up to 40 hours', colour: 'Graphite', size: '40mm' }),
  item({ name: 'Noise ColorFit Pro 5', slug: 'noise-colorfit-pro-5', brand: 'Noise', category: 'smart-watches', price: 4999, discountPrice: 2999, tags: ['watch', 'noise', 'fitness'], highlights: ['AMOLED display', 'Bluetooth calling', '7-day battery'], display: '1.85-inch AMOLED', battery: '7 days', colour: 'Charcoal', size: 'One size' }),
  item({ name: 'Fire-Boltt Invincible', slug: 'fire-boltt-invincible', brand: 'Fire-Boltt', category: 'smart-watches', price: 4999, discountPrice: 2499, stock: 0, tags: ['watch', 'fire-boltt', 'fitness'], highlights: ['Large display', 'Calling feature', 'Currently out of stock'], display: '2.01-inch HD', battery: '7 days', colour: 'Black', size: 'One size' }),
  item({ name: 'Garmin Venu 3', slug: 'garmin-venu-3', brand: 'Garmin', category: 'smart-watches', price: 45990, discountPrice: 39990, warrantyMonths: 24, tags: ['watch', 'garmin', 'fitness'], highlights: ['Accurate GPS', 'Sleep coaching', '14-day battery'], display: 'AMOLED', battery: 'Up to 14 days', colour: 'Silver', size: '45mm' }),

  item({ name: 'Nike Air Max Excee', slug: 'nike-air-max-excee', brand: 'Nike', category: 'shoes', price: 9995, discountPrice: 7995, returnWindowDays: 14, warrantyMonths: 3, tags: ['shoes', 'nike', 'sneakers'], highlights: ['Visible Air cushioning', 'Leather and mesh upper', 'Everyday trainer'], colour: 'White', size: 'UK 6 to UK 11', material: 'Leather and mesh' }),
  item({ name: 'Nike Revolution 7', slug: 'nike-revolution-7', brand: 'Nike', category: 'shoes', price: 4695, discountPrice: 3695, returnWindowDays: 14, warrantyMonths: 3, tags: ['shoes', 'nike', 'running'], highlights: ['Light road runner', 'Soft foam', 'Breathable mesh'], colour: 'Black', size: 'UK 6 to UK 11', material: 'Mesh' }),
  item({ name: 'Adidas Ultraboost 5', slug: 'adidas-ultraboost-5', brand: 'Adidas', category: 'shoes', price: 17999, discountPrice: 14999, returnWindowDays: 14, warrantyMonths: 6, tags: ['shoes', 'adidas', 'running'], highlights: ['Boost cushioning', 'Continental rubber', 'Long-run comfort'], colour: 'Core black', size: 'UK 6 to UK 11', material: 'Primeknit' }),
  item({ name: 'Puma RS-X', slug: 'puma-rs-x', brand: 'Puma', category: 'shoes', price: 10999, discountPrice: 8999, returnWindowDays: 14, warrantyMonths: 3, tags: ['shoes', 'puma', 'sneakers'], highlights: ['Chunky sole', 'Bold colour blocking', 'Casual wear'], colour: 'White and black', size: 'UK 6 to UK 11', material: 'Synthetic' }),
  item({ name: 'Campus North Plus', slug: 'campus-north-plus', brand: 'Campus', category: 'shoes', price: 1999, discountPrice: 1499, stock: 0, returnWindowDays: 14, warrantyMonths: 3, tags: ['shoes', 'campus', 'sneakers'], highlights: ['Lightweight casual shoe', 'Currently out of stock'], colour: 'Navy', size: 'UK 6 to UK 10', material: 'Mesh' }),
  item({ name: 'Woodland Camel Boots', slug: 'woodland-camel-boots', brand: 'Woodland', category: 'shoes', price: 4999, discountPrice: 3999, returnWindowDays: 14, warrantyMonths: 6, tags: ['shoes', 'woodland', 'boots'], highlights: ['Oil-resistant sole', 'Leather upper', 'Weekend boot'], colour: 'Camel', size: 'UK 7 to UK 11', material: 'Leather' }),

  item({ name: "Levi's 511 Slim Jeans", slug: 'levis-511-jeans', brand: "Levi's", category: 'mens-clothing', price: 3999, discountPrice: 2999, returnWindowDays: 14, warrantyMonths: 0, tags: ['mens', 'jeans', 'levis'], highlights: ['Slim through the leg', 'Stretch denim', 'Sits below the waist'], colour: 'Dark indigo', size: '30 to 38', material: 'Cotton stretch' }),
  item({ name: 'Allen Solly Oxford Shirt', slug: 'allen-solly-oxford-shirt', brand: 'Allen Solly', category: 'mens-clothing', price: 2499, discountPrice: 1899, returnWindowDays: 14, warrantyMonths: 0, tags: ['mens', 'shirt', 'formal'], highlights: ['Button-down collar', 'Office cotton', 'Easy iron'], colour: 'White', size: 'S to XXL', material: 'Cotton' }),
  item({ name: 'Peter England Formal Trousers', slug: 'peter-england-trousers', brand: 'Peter England', category: 'mens-clothing', price: 2799, discountPrice: 2199, returnWindowDays: 14, warrantyMonths: 0, tags: ['mens', 'trousers', 'formal'], highlights: ['Flat front', 'Wrinkle resistant', 'Office fit'], colour: 'Navy', size: '30 to 38', material: 'Poly viscose' }),
  item({ name: 'Roadster Graphic Tee', slug: 'roadster-graphic-tee', brand: 'Roadster', category: 'mens-clothing', price: 899, discountPrice: 599, returnWindowDays: 14, warrantyMonths: 0, tags: ['mens', 'tshirt', 'casual'], highlights: ['Soft cotton', 'Regular fit', 'Weekend tee'], colour: 'Black', size: 'S to XXL', material: 'Cotton' }),
  item({ name: 'Raymond Textured Blazer', slug: 'raymond-blazer', brand: 'Raymond', category: 'mens-clothing', price: 9999, discountPrice: 7999, returnWindowDays: 14, warrantyMonths: 0, tags: ['mens', 'blazer', 'formal'], highlights: ['Textured weave', 'Half canvas', 'Wedding guest ready'], colour: 'Charcoal', size: '38 to 44', material: 'Wool blend' }),
  item({ name: 'Jack & Jones Polo', slug: 'jack-jones-polo', brand: 'Jack & Jones', category: 'mens-clothing', price: 2499, discountPrice: 1799, returnWindowDays: 14, warrantyMonths: 0, tags: ['mens', 'polo', 'casual'], highlights: ['Pique cotton', 'Regular fit', 'Smart casual'], colour: 'Navy', size: 'S to XXL', material: 'Cotton' }),

  item({ name: 'Biba Cotton Kurta', slug: 'biba-cotton-kurta', brand: 'Biba', category: 'womens-clothing', price: 2499, discountPrice: 1999, returnWindowDays: 14, warrantyMonths: 0, tags: ['womens', 'kurta', 'cotton'], highlights: ['Straight cotton kurta', 'Side slits', 'Festive print'], colour: 'Marigold', size: 'S to XXL', material: 'Cotton' }),
  item({ name: 'Libas Anarkali Kurta', slug: 'libas-anarkali', brand: 'Libas', category: 'womens-clothing', price: 3299, discountPrice: 2499, returnWindowDays: 14, warrantyMonths: 0, tags: ['womens', 'kurta', 'anarkali'], highlights: ['Flared silhouette', 'Printed yoke', 'Occasion wear'], colour: 'Teal', size: 'S to XXL', material: 'Rayon' }),
  item({ name: "Levi's 711 Women Jeans", slug: 'levis-711-jeans', brand: "Levi's", category: 'womens-clothing', price: 4499, discountPrice: 3499, returnWindowDays: 14, warrantyMonths: 0, tags: ['womens', 'jeans', 'levis'], highlights: ['Skinny fit', 'Stretch denim', 'Mid rise'], colour: 'Black', size: '26 to 34', material: 'Cotton stretch' }),
  item({ name: 'AND Floral Dress', slug: 'and-floral-dress', brand: 'AND', category: 'womens-clothing', price: 3499, discountPrice: 2799, returnWindowDays: 14, warrantyMonths: 0, tags: ['womens', 'dress'], highlights: ['Fit and flare', 'Lined bodice', 'Day to dinner'], colour: 'Ivory floral', size: 'XS to XL', material: 'Viscose' }),
  item({ name: 'Aurelia Palazzo Set', slug: 'aurelia-palazzo-set', brand: 'Aurelia', category: 'womens-clothing', price: 2999, discountPrice: 2299, returnWindowDays: 14, warrantyMonths: 0, tags: ['womens', 'kurta', 'palazzo'], highlights: ['Kurta with palazzo', 'Hand-block print', 'Comfortable drape'], colour: 'Indigo', size: 'S to XXL', material: 'Cotton' }),
  item({ name: 'W Solid Top', slug: 'w-solid-top', brand: 'W', category: 'womens-clothing', price: 1299, discountPrice: 899, returnWindowDays: 14, warrantyMonths: 0, tags: ['womens', 'top', 'casual'], highlights: ['Round neck', 'Soft knit', 'Easy layering'], colour: 'Rust', size: 'S to XL', material: 'Cotton blend' }),

  item({ name: 'LG 260 L Frost Free Refrigerator', slug: 'lg-260l-fridge', brand: 'LG', category: 'home-appliances', price: 32990, discountPrice: 28990, large: true, warrantyMonths: 12, tags: ['appliance', 'fridge', 'lg'], highlights: ['Smart inverter compressor', '260 litre family size', 'Stabilizer free'], capacity: '260 L', energy: '3 star', colour: 'Shiny steel' }),
  item({ name: 'Samsung 7 kg Front Load Washer', slug: 'samsung-7kg-washer', brand: 'Samsung', category: 'home-appliances', price: 28990, discountPrice: 24990, large: true, warrantyMonths: 24, tags: ['appliance', 'washer', 'samsung'], highlights: ['Hygiene steam', 'Digital inverter', '7 kg capacity'], capacity: '7 kg', energy: '5 star', colour: 'White' }),
  item({ name: 'Philips Essential Airfryer', slug: 'philips-airfryer', brand: 'Philips', category: 'home-appliances', price: 10999, discountPrice: 8999, tags: ['appliance', 'airfryer', 'philips'], highlights: ['RapidAir technology', '4.1 litre basket', 'Easy-clean nonstick'], capacity: '4.1 L', colour: 'Black' }),
  item({ name: 'Prestige Deluxe Pressure Cooker', slug: 'prestige-cooker', brand: 'Prestige', category: 'home-appliances', price: 2999, discountPrice: 2499, warrantyMonths: 60, tags: ['appliance', 'cooker', 'prestige'], highlights: ['Controlled gasket release', '5 litre', 'Induction friendly'], capacity: '5 L', material: 'Aluminium', colour: 'Silver' }),
  item({ name: 'Havells Stealth Air Fan', slug: 'havells-stealth-fan', brand: 'Havells', category: 'home-appliances', price: 4299, discountPrice: 3499, warrantyMonths: 24, tags: ['appliance', 'fan', 'havells'], highlights: ['Quiet motor', 'High air delivery', '2 year warranty'], colour: 'White', size: '1200 mm' }),
  item({ name: 'Eureka Forbes Vacuum Cleaner', slug: 'eureka-forbes-vacuum', brand: 'Eureka Forbes', category: 'home-appliances', price: 9999, discountPrice: 7999, tags: ['appliance', 'vacuum'], highlights: ['Cyclonic suction', '2-in-1 blower', 'HEPA filtration'], colour: 'Red', capacity: '2 L dust tank' }),

  item({ name: 'Anker 65W USB-C Charger', slug: 'anker-65w-charger', brand: 'Anker', category: 'accessories', price: 3499, discountPrice: 2999, warrantyMonths: 18, tags: ['accessory', 'charger', 'anker'], highlights: ['Charges a laptop', 'GaN, so it stays small', 'Foldable pins'], colour: 'White', connectivity: 'USB-C 65W' }),
  item({ name: 'boAt Stone 350 Speaker', slug: 'boat-stone-350', brand: 'boAt', category: 'accessories', price: 2499, discountPrice: 1699, tags: ['accessory', 'speaker', 'boat'], highlights: ['IPX7 waterproof', '12-hour playtime', 'Punchy outdoor sound'], battery: '12 hours', colour: 'Black', connectivity: 'Bluetooth' }),
  item({ name: 'Logitech MX Master 3S', slug: 'logitech-mx-master-3s', brand: 'Logitech', category: 'accessories', price: 10995, discountPrice: 8995, tags: ['accessory', 'mouse', 'logitech'], highlights: ['Quiet clicks', '8K DPI sensor', 'Multi-device'], colour: 'Graphite', connectivity: 'Bluetooth and Bolt' }),
  item({ name: 'SanDisk 1TB Portable SSD', slug: 'sandisk-1tb-ssd', brand: 'SanDisk', category: 'accessories', price: 8999, discountPrice: 7499, warrantyMonths: 36, tags: ['accessory', 'ssd', 'sandisk'], highlights: ['Up to 800MB/s', 'Pocket size', '3-year warranty'], storage: '1TB', colour: 'Black', connectivity: 'USB-C' }),
  item({ name: 'Spigen Ultra Hybrid Case', slug: 'spigen-iphone-case', brand: 'Spigen', category: 'accessories', price: 1999, discountPrice: 1499, warrantyMonths: 6, tags: ['accessory', 'case', 'spigen'], highlights: ['Clear back', 'Raised camera lip', 'Fits iPhone 17'], colour: 'Crystal clear', material: 'TPU and polycarbonate' }),
  item({ name: 'Portronics 20000mAh Power Bank', slug: 'portronics-power-bank', brand: 'Portronics', category: 'accessories', price: 2499, discountPrice: 1999, tags: ['accessory', 'powerbank', 'portronics'], highlights: ['20,000 mAh', '22.5W output', 'Two devices at once'], capacity: '20000 mAh', colour: 'Blue', connectivity: 'USB-C and USB-A' }),
];

export function photosFor(category, index) {
  const list = photos[category] || photos.accessories;
  return [list[index % list.length], list[(index + 1) % list.length]];
}

const SPEC_LABELS = {
  display: 'Display',
  camera: 'Rear camera',
  cameraQuality: 'Camera quality',
  battery: 'Battery',
  storage: 'Storage',
  processor: 'Processor',
  ram: 'RAM',
  gpu: 'Graphics',
  os: 'Operating system',
  colour: 'Colour',
  size: 'Size',
  material: 'Material',
  capacity: 'Capacity',
  energy: 'Energy rating',
  connectivity: 'Connectivity',
};

export function specificationsFor(product) {
  return Object.entries(SPEC_LABELS)
    .filter(([key]) => product[key])
    .map(([key, label]) => ({ key: label, value: String(product[key]) }));
}

export const couponSeeds = [
  { code: 'SAVE10', description: '10% off, up to ₹5,000, on orders of ₹999 or more.', type: 'percent', value: 10, minOrder: 999, maxDiscount: 5000 },
  { code: 'WELCOME500', description: '₹500 off on orders of ₹2,999 or more.', type: 'flat', value: 500, minOrder: 2999, maxDiscount: 500 },
  { code: 'FLAT1000', description: '₹1,000 off on orders of ₹9,999 or more.', type: 'flat', value: 1000, minOrder: 9999, maxDiscount: 1000 },
];

export const deliverySeeds = [
  { pincode: '560001', city: 'Bengaluru', state: 'Karnataka', serviceable: true, standardDays: 2, expressAvailable: true, expressDays: 1, codAvailable: true },
  { pincode: '560038', city: 'Bengaluru', state: 'Karnataka', serviceable: true, standardDays: 2, expressAvailable: true, expressDays: 1, codAvailable: true },
  { pincode: '110001', city: 'New Delhi', state: 'Delhi', serviceable: true, standardDays: 3, expressAvailable: true, expressDays: 1, codAvailable: true },
  { pincode: '400001', city: 'Mumbai', state: 'Maharashtra', serviceable: true, standardDays: 3, expressAvailable: true, expressDays: 1, codAvailable: true },
  { pincode: '500001', city: 'Hyderabad', state: 'Telangana', serviceable: true, standardDays: 3, expressAvailable: true, expressDays: 1, codAvailable: true },
  { pincode: '600001', city: 'Chennai', state: 'Tamil Nadu', serviceable: true, standardDays: 3, expressAvailable: true, expressDays: 1, codAvailable: true },
  { pincode: '700001', city: 'Kolkata', state: 'West Bengal', serviceable: true, standardDays: 4, expressAvailable: true, expressDays: 2, codAvailable: true },
  { pincode: '411001', city: 'Pune', state: 'Maharashtra', serviceable: true, standardDays: 3, expressAvailable: true, expressDays: 1, codAvailable: true },
  { pincode: '380001', city: 'Ahmedabad', state: 'Gujarat', serviceable: true, standardDays: 4, expressAvailable: true, expressDays: 2, codAvailable: true },
  { pincode: '682001', city: 'Kochi', state: 'Kerala', serviceable: true, standardDays: 4, expressAvailable: true, expressDays: 2, codAvailable: true },
  { pincode: '302001', city: 'Jaipur', state: 'Rajasthan', serviceable: true, standardDays: 4, expressAvailable: false, expressDays: null, codAvailable: true },
  { pincode: '999999', city: 'Unserviceable', state: 'NA', serviceable: false, standardDays: 0, expressAvailable: false, expressDays: null, codAvailable: false },
];
