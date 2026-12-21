import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true },
    restaurantSlug: { type: String, required: true, index: true },
    restaurantName: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    category: { type: String, default: 'Meals' },
    cuisine: { type: String, default: 'North Indian' },
    diet: { type: String, enum: ['veg', 'egg', 'non-veg'], default: 'veg', index: true },
    basePrice: { type: Number, required: true },
    mrp: { type: Number, required: true },
    portionGrams: { type: Number, required: true },
    calories: { type: Number, required: true },
    proteinGrams: { type: Number, default: 10 },
    rating: { type: Number, default: 4.2 },
    mealWindows: {
      type: [String],
      default: ['lunch', 'dinner'],
    },
    tags: { type: [String], default: [] },
    isSubscriptionEligible: { type: Boolean, default: false },
    isGroupCombo: { type: Boolean, default: false },
    servesCount: { type: Number, default: 1 },
    imageUrl: { type: String, default: '' },
    emoji: { type: String, default: '🍱' },
  },
  { timestamps: true }
);

menuItemSchema.index({ basePrice: 1, diet: 1 });
export const MenuItem = mongoose.models.MenuItem || mongoose.model('MenuItem', menuItemSchema);
