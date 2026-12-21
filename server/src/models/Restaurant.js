import mongoose from 'mongoose';

const restaurantSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    cuisine: { type: [String], default: [] },
    distanceKm: { type: Number, required: true },
    etaMin: { type: Number, required: true },
    rating: { type: Number, default: 4.3 },
    deliveryFee: { type: Number, required: true },
    packagingFee: { type: Number, default: 5 },
    freeDeliveryAbove: { type: Number, default: 199 },
    openLate: { type: Boolean, default: false },
    openInVacation: { type: Boolean, default: true },
    campusPartner: { type: Boolean, default: false },
    area: { type: String, default: 'Campus Gate 2' },
    couponCode: { type: String, default: '' },
    couponDiscountPct: { type: Number, default: 0 },
    couponMaxDiscount: { type: Number, default: 0 },
    imageEmoji: { type: String, default: '🍛' },
    accentColor: { type: String, default: '#FC8019' },
  },
  { timestamps: true }
);

export const Restaurant = mongoose.models.Restaurant || mongoose.model('Restaurant', restaurantSchema);
