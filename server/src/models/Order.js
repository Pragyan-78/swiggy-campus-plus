import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    source: { type: String, enum: ['budget-finder', 'ai-pick', 'group-order', 'messpass'], default: 'budget-finder' },
    restaurantSlug: { type: String, required: true },
    restaurantName: { type: String, required: true },
    itemSku: { type: String, required: true },
    itemName: { type: String, required: true },
    diet: { type: String, default: 'veg' },
    cuisine: { type: String, default: 'North Indian' },
    quantity: { type: Number, default: 1 },
    basePrice: { type: Number, required: true },
    totalPaid: { type: Number, required: true },
    savedAmount: { type: Number, default: 0 },
    status: { type: String, enum: ['placed', 'preparing', 'out_for_delivery', 'delivered'], default: 'delivered' },
    orderedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);
