import mongoose from 'mongoose';
import { createSlug } from '../utils/slugify.js';

const imageSchema = new mongoose.Schema(
  {
    public_id: { type: String, required: true },
    url: { type: String, required: true },
  },
  { _id: false },
);

const sizeSchema = new mongoose.Schema(
  {
    size: { type: String, required: true }, // XS, S, M, L, XL, XXL, 3XL, Free
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    sku: String,
    isAvailable: { type: Boolean, default: true },
  },
  { _id: false },
);

const colorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    hex: { type: String, required: true },
    image: { type: String },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: false },
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 200,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: 5000,
    },
    shortDescription: {
      type: String,
      maxlength: 300,
    },
    // Base price (for display, actual price varies by size)
    basePrice: {
      type: Number,
      required: [true, 'Base price is required'],
      min: 0,
    },
    discountPrice: {
      type: Number,
      min: 0,
      default: 0,
    },
    discountPercent: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    sku: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    images: [imageSchema],
    // Clothing-specific fields
    sizes: [sizeSchema],
    colors: [colorSchema],
    fabric: {
      type: String,
      trim: true,
    },
    material: {
      type: String,
      trim: true,
    },
    careInstructions: [String],
    fitType: {
      type: String,
      enum: ['Regular', 'Slim', 'Oversized', 'Relaxed', 'Body-hugging', 'A-line', 'Empire', 'Flared', 'Asymmetric'],
      default: 'Regular',
    },
    style: {
      type: String,
      trim: true,
    },
    season: {
      type: [String],
      enum: ['Spring', 'Summer', 'Monsoon', 'Autumn', 'Winter', 'All Season'],
      default: ['All Season'],
    },
    occasion: {
      type: [String],
      enum: ['Casual', 'Party', 'Wedding', 'Festive', 'Office', 'Date Night', 'Beach', 'Cocktail', 'Formal', 'Traditional', 'Travel', 'Loungewear'],
      default: ['Casual'],
    },
    pattern: {
      type: String,
      trim: true,
    },
    neckline: {
      type: String,
      enum: ['Round', 'V-Neck', 'Scoop', 'Sweetheart', 'Off-shoulder', 'Boat', 'Square', 'Halter', 'Turtle', 'Collared', 'Strapless', 'Keyhole', 'Notch', 'Mandarin', 'None'],
    },
    sleeve: {
      type: String,
      enum: ['Sleeveless', 'Cap Sleeve', 'Short Sleeve', 'Half Sleeve', 'Three-Quarter', 'Long Sleeve', 'Puff Sleeve', 'Balloon', 'Bell', 'Flutter', 'Bishop', 'Kimono', 'Strapless', 'Cold-shoulder','Off-shoulder'],
    },
    length: {
      type: String,
      enum: ['Crop', 'Above Knee', 'Knee Length', 'Below Knee', 'Midi', 'Maxi', 'Floor Length', 'Mini', 'Tea Length', 'Asymmetric'],
    },
    waistband: {
      type: String,
      enum: ['High-rise', 'Mid-rise', 'Low-rise', 'Elasticated', 'Belted', 'No Waistband'],
    },
    closure: {
      type: String,
      enum: ['Zip', 'Button', 'Hook & Eye', 'Drawstring', 'Elastic', 'Wrap', 'Magnetic', 'Lace-up', 'Tie-up'],
    },
    // Customization options
    isCustomizable: { type: Boolean, default: true },
    hasStitchingOption: { type: Boolean, default: false },
    hasSizeChart: { type: Boolean, default: true },
    maxStitchingDays: { type: Number, default: 7 },
    // Legacy / meta
    isAvailable: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: true },
    isTrending: { type: Boolean, default: false },
    tags: [String],
    ratings: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 },
    },
    reviewsCount: { type: Number, default: 0 },
    totalSold: { type: Number, default: 0 },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: Date,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

productSchema.index({ name: 'text', description: 'text', tags: 'text', style: 'text' });
productSchema.index({ basePrice: 1 });
productSchema.index({ 'ratings.average': -1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ fabric: 1 });
productSchema.index({ fitType: 1 });
productSchema.index({ season: 1 });
productSchema.index({ occasion: 1 });

productSchema.virtual('finalPrice').get(function () {
  return this.discountPrice > 0 ? this.discountPrice : this.basePrice;
});

productSchema.virtual('inStock').get(function () {
  return this.sizes?.some(s => s.stock > 0 && s.isAvailable) || false;
});

productSchema.virtual('inStockCount').get(function () {
  return (this.sizes || []).reduce((acc, s) => acc + s.stock, 0);
});

productSchema.virtual('discountAmount').get(function () {
  if (this.discountPrice > 0) return this.basePrice - this.discountPrice;
  if (this.discountPercent > 0) return (this.basePrice * this.discountPercent) / 100;
  return 0;
});

productSchema.pre('save', function (next) {
  if (this.isModified('name') || !this.slug) {
    this.slug = createSlug(this.name) + '-' + Date.now().toString(36);
  }
  if (!this.sku) {
    this.sku = 'HM-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(Math.random() * 1000);
  }
  if (this.discountPrice > 0 && this.basePrice > 0) {
    this.discountPercent = Math.round(((this.basePrice - this.discountPrice) / this.basePrice) * 100);
  }
  next();
});

productSchema.pre(/^find/, function (next) {
  if (this.getOptions().includeDeleted !== true) {
    this.where({ isDeleted: false });
  }
  next();
});

const Product = mongoose.model('Product', productSchema);
export default Product;