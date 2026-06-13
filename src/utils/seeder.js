import 'dotenv/config';
console.log("MONGODB_URI =", process.env.MONGODB_URI);
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import { StoreSettings } from '../models/Settings.js';
import logger from './logger.js';
import slugify from "slugify";

// Women's fashion categories
const CATS = [
  ['Dresses', 1, true],
  ['Tops & Blouses', 2, true],
  ['Ethnic Wear', 3, true],
  ['Indo-Western', 4, true],
  ['Co-ords & Sets', 5, true],
  ['Jumpsuits & Rompers', 6, true],
  ['Skirts & Palazzos', 7, false],
  ['Trousers & Pants', 8, false],
  ['Jackets & Blazers', 9, false],
  ['Activewear', 10, false],
  ['Lingerie & Sleepwear', 11, false],
  ['Kurtis & Tunics', 12, true],
  ['Sarees & Lehengas', 13, true],
  ['Swimwear', 14, false],
  ['Accessories', 15, false],
  ['Blazers & Shrugs', 16, false],
].map(([name, order, isFeatured]) => ({
  name,
  order,
  isFeatured,
  description: "Stylish " + name + " for every woman",
  slug: slugify(name, { lower: true, strict: true })
}));

const COMMON_IMAGES = [
  'photo-1595777457583-95e059d581b8',
  'photo-1564257631407-4deb1f99d992',
  'photo-1572804013309-59a88b7e92f1',
  'photo-1583744946564-b52ac1c389c8',
  'photo-1593030761757-71fae45fa0e7',
  'photo-1581044777550-4c0a0e1b7e6c',
  'photo-1595777457583-95e059d581b8',
  'photo-1564257631407-4deb1f99d992',
];

const COLORS = [
  { name: 'Black', hex: '#000000' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Navy Blue', hex: '#000080' },
  { name: 'Rose Pink', hex: '#FF66B2' },
  { name: 'Coral', hex: '#FF7F50' },
  { name: 'Lavender', hex: '#E6E6FA' },
  { name: 'Olive Green', hex: '#556B2F' },
  { name: 'Burgundy', hex: '#800020' },
  { name: 'Sky Blue', hex: '#87CEEB' },
  { name: 'Mustard Yellow', hex: '#FFDB58' },
];

const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];

const makeSizes = (basePrice) => {
  const priceTiers = { XS: -200, S: -100, M: 0, L: 100, XL: 200, '2XL': 400, '3XL': 600 };
  return SIZES.map((size, i) => ({
    size,
    price: Math.max(basePrice + (priceTiers[size] || 0), basePrice - 200),
    stock: Math.floor(Math.random() * 30) + 5,
    sku: 'HM-' + size + '-' + Date.now().toString(36).toUpperCase().slice(-4) + i,
    isAvailable: true,
  }));
};

const makeColors = () => {
  const num = Math.floor(Math.random() * 4) + 2;
  const shuffled = [...COLORS].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, num);
};

const PRODS = [
  { name: 'Floral Print Midi Dress', basePrice: 2499, dp: 1899, cat: 0, feat: true, best: true, new: true, fabric: 'Cotton', fitType: 'A-line', sleeve: 'Short Sleeve', length: 'Midi', pattern: 'Floral', neckline: 'V-Neck' },
  { name: 'Linen Wrap Dress', basePrice: 2999, dp: 2499, cat: 0, feat: true, best: true, fabric: 'Linen', fitType: 'Regular', sleeve: 'Three-Quarter', length: 'Above Knee', pattern: 'Solid', neckline: 'V-Neck' },
  { name: 'Silk Midi Slip Dress', basePrice: 3999, dp: 3499, cat: 0, feat: true, trend: true, new: true, fabric: 'Silk', fitType: 'Slim', sleeve: 'Sleeveless', length: 'Midi', pattern: 'Solid', neckline: 'Sweetheart' },
  { name: 'Ruffled Off-shoulder Top', basePrice: 1799, dp: 1299, cat: 1, feat: true, best: true, fabric: 'Crepe', fitType: 'Regular', sleeve: 'Off-shoulder', pattern: 'Solid', neckline: 'Off-shoulder' },
  { name: 'Classic Cotton Blouse', basePrice: 1499, dp: 999, cat: 1, new: true, fabric: 'Cotton', fitType: 'Regular', sleeve: 'Short Sleeve', pattern: 'Striped', neckline: 'Collared' },
  { name: 'Embroidered Linen Top', basePrice: 2199, dp: 1799, cat: 1, feat: true, fabric: 'Linen', fitType: 'Relaxed', sleeve: 'Half Sleeve', pattern: 'Embroidered', neckline: 'Round' },
  { name: 'Designer Lehenga Set', basePrice: 12999, dp: 9999, cat: 12, feat: true, best: true, new: true, fabric: 'Silk', fitType: 'Flared', sleeve: 'Cap Sleeve', length: 'Floor Length', pattern: 'Embroidered', neckline: 'Sweetheart', occasion: 'Wedding' },
  { name: 'Cotton Anarkali Kurti', basePrice: 2499, dp: 1999, cat: 11, feat: true, best: true, fabric: 'Cotton', fitType: 'A-line', sleeve: 'Long Sleeve', length: 'Maxi', pattern: 'Printed', neckline: 'Round' },
  { name: 'Geometric Print Co-ord Set', basePrice: 3499, dp: 2799, cat: 4, feat: true, trend: true, new: true, fabric: 'Rayon', fitType: 'Regular', sleeve: 'Half Sleeve', length: 'Above Knee', pattern: 'Geometric', neckline: 'V-Neck' },
  { name: 'Wide Leg Palazzos', basePrice: 1999, dp: 1499, cat: 7, best: true, fabric: 'Rayon', fitType: 'Flared', waistband: 'High-rise', pattern: 'Solid' },
  { name: 'Strappy Jumpsuit', basePrice: 2999, dp: 2499, cat: 5, feat: true, new: true, fabric: 'Crepe', fitType: 'Slim', sleeve: 'Sleeveless', length: 'Midi', pattern: 'Solid', neckline: 'V-Neck', closure: 'Zip' },
  { name: 'Denim Jacket', basePrice: 3499, dp: 2999, cat: 8, feat: true, best: true, fabric: 'Denim', fitType: 'Regular', sleeve: 'Long Sleeve', pattern: 'Solid', closure: 'Button' },
  { name: 'Pleated Mini Skirt', basePrice: 1799, dp: 1299, cat: 6, new: true, fabric: 'Polyester', fitType: 'A-line', length: 'Mini', pattern: 'Plaid', waistband: 'High-rise', closure: 'Zip' },
  { name: 'Lace Trim Bodysuit', basePrice: 1299, dp: 899, cat: 10, trend: true, fabric: 'Cotton', fitType: 'Body-hugging', sleeve: 'Sleeveless', pattern: 'Lace', neckline: 'Sweetheart', closure: 'Hook & Eye' },
];

export const seedDatabase = async () => {
  try {
    await Promise.all([User.deleteMany({}), Category.deleteMany({}), Product.deleteMany({}), Coupon.deleteMany({}), StoreSettings.deleteMany({})]);

    const admin = await User.create({ name: 'Admin', email: 'admin@handmate.in', password: 'admin123', role: 'admin', isEmailVerified: true, phone: '+91 9876543210' });
    logger.info('Admin: admin@handmate.in / admin123');
    await User.create({ name: 'Priya Sharma', email: 'customer@handmate.in', password: 'customer123', role: 'customer', isEmailVerified: true, phone: '+91 9876543211' });
    logger.info('Customer: customer@handmate.in / customer123');

    const categories = await Category.insertMany(CATS);
    logger.info(categories.length + ' categories created');

    const products = PRODS.map((p) => ({
      name: p.name,
      slug: slugify(p.name, { lower: true, strict: true }) + '-' + Date.now().toString(36),
      description: 'Upgrade your wardrobe with this stunning ' + p.name.toLowerCase() + '. Crafted from premium ' + (p.fabric || 'fabric') + ' with a ' + (p.fitType || 'regular') + ' fit. ' + (p.pattern ? p.pattern + ' pattern' : 'Solid color') + ' design perfect for ' + (p.occasion || 'any occasion') + '. Complete your look with our handpicked collection.',
      shortDescription: 'Stylish ' + p.name + ' in premium ' + (p.fabric || 'fabric') + '. ' + (p.pattern || 'Solid') + ' design.',
      basePrice: p.basePrice,
      discountPrice: p.dp || 0,
      isFeatured: !!p.feat,
      isBestSeller: !!p.best,
      isNewArrival: !!p.new,
      isTrending: !!p.trend,
      sizes: makeSizes(p.dp || p.basePrice),
      colors: makeColors(),
      fabric: p.fabric || 'Cotton',
      material: p.fabric || 'Cotton Blend',
      careInstructions: ['Machine wash cold', 'Tumble dry low', 'Do not bleach', 'Iron low heat'],
      fitType: p.fitType || 'Regular',
      season: ['All Season'],
      occasion: p.occasion ? [p.occasion] : ['Casual', 'Party'],
      sleeve: p.sleeve || 'Short Sleeve',
      neckline: p.neckline || 'Round',
      length: p.length || 'Above Knee',
      waistband: p.waistband,
      closure: p.closure,
      pattern: p.pattern || 'Solid',
      isCustomizable: true,
      hasStitchingOption: Math.random() > 0.5,
      hasSizeChart: true,
      maxStitchingDays: Math.floor(Math.random() * 7) + 3,
      tags: [p.name.toLowerCase().split(' ')[0], (p.fabric || 'cotton').toLowerCase(), (p.pattern || 'solid').toLowerCase()],
      images: [{
        public_id: 'sample/' + (COMMON_IMAGES[PRODS.indexOf(p) % COMMON_IMAGES.length]),
        url: 'https://images.unsplash.com/' + (COMMON_IMAGES[PRODS.indexOf(p) % COMMON_IMAGES.length]) + '?w=800'
      }],
      category: categories[p.cat]._id,
      createdBy: admin._id,
      totalSold: Math.floor(Math.random() * 100),
    }));
    const created = await Product.insertMany(products);
    logger.info(created.length + ' products created');

    await Coupon.insertMany([
      {
        code: 'HM10',
        slug: slugify('HM10', { lower: true, strict: true }),
        name: 'Handmate 10% Off',
        description: 'Get 10% off on your first order',
        discountType: 'percentage',
        discountValue: 10,
        maxDiscountAmount: 500,
        minOrderAmount: 999,
        usagePerUser: 1,
        validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
      },
      {
        code: 'STYLE20',
        slug: slugify('STYLE20', { lower: true, strict: true }),
        name: 'Style 20% Off',
        description: '20% off above ₹1999',
        discountType: 'percentage',
        discountValue: 20,
        maxDiscountAmount: 1000,
        minOrderAmount: 1999,
        usagePerUser: 2,
        validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
      },
      {
        code: 'FLAT250',
        slug: slugify('FLAT250', { lower: true, strict: true }),
        name: 'Flat ₹250 Off',
        description: 'Flat ₹250 off above ₹1499',
        discountType: 'fixed',
        discountValue: 250,
        minOrderAmount: 1499,
        usagePerUser: 1,
        validUntil: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
      }
    ]);
    logger.info('3 coupons created');

    await StoreSettings.create({
      siteName: 'Handmate',
      tagline: 'Custom fashion, crafted for you',
      description: 'Premium custom clothing for women. Every piece tailored to perfection.',
      contactEmail: 'hello@handmate.in',
      contactPhone: '+91 9876543210',
      address: 'Fashion Street, Mumbai, India',
      businessHours: 'Mon-Sun: 9:00 AM - 9:00 PM',
      whatsapp: '+91 9876543210',
      social: { facebook: 'https://facebook.com/handmate', instagram: 'https://instagram.com/handmate', twitter: 'https://twitter.com/handmate' },
      heroBanners: [
        { title: 'Designed for Every Woman', subtitle: 'Custom-fit fashion that celebrates you', ctaText: 'Explore Collection', ctaLink: '/shop', isActive: true, order: 1 },
        { title: 'New Summer Edit', subtitle: 'Fresh styles, vibrant colors — your season awaits', ctaText: 'Shop New', ctaLink: '/shop?isNewArrival=true', isActive: true, order: 2 },
        { title: 'Custom Stitching Available', subtitle: 'Get your perfect fit with our tailoring service', ctaText: 'Learn More', ctaLink: '/shop?isCustomizable=true', isActive: true, order: 3 },
      ],
      shippingCharge: 99,
      freeShippingThreshold: 999,
      taxPercent: 5,
    });
    logger.info('Store settings created');

    logger.info('Seeding complete!');
  } catch (error) {
    logger.error('Seeding failed: ' + error.message);
    throw error;
  }
};

// Run if called directly
if (import.meta.url === 'file://' + process.argv[1]) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase();
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      logger.error(err);
      process.exit(1);
    }
  })();
}

export default seedDatabase;