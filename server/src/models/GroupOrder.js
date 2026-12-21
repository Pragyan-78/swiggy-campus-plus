import mongoose from 'mongoose';

const groupItemSchema = new mongoose.Schema(
  {
    itemSku: { type: String, required: true },
    name: { type: String, required: true },
    diet: { type: String, default: 'veg' },
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, default: 1, min: 1 },
    addedById: { type: String, required: true },
    addedByName: { type: String, required: true },
  },
  { _id: true }
);

const memberSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    name: { type: String, required: true },
    avatar: { type: String, default: '' },
    room: { type: String, default: '' },
    joinedAt: { type: Date, default: Date.now },
    isHost: { type: Boolean, default: false },
    paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
    paidAt: { type: Date, default: null },
  },
  { _id: false }
);

const groupOrderSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    hostelName: { type: String, required: true },
    dropPoint: { type: String, default: 'Main Hostel Gate' },
    restaurantSlug: { type: String, required: true },
    restaurantName: { type: String, required: true },
    hostUserId: { type: String, required: true },
    status: {
      type: String,
      enum: ['open', 'locked', 'ordered', 'delivered', 'cancelled'],
      default: 'open',
      index: true,
    },
    lockAt: { type: Date, required: true },
    members: { type: [memberSchema], default: [] },
    items: { type: [groupItemSchema], default: [] },
    deliveryFeeSolo: { type: Number, default: 30 },
    packagingFeeTotal: { type: Number, default: 15 },
    platformFee: { type: Number, default: 6 },
    groupDiscountPct: { type: Number, default: 10 },
  },
  { timestamps: true }
);

export const GroupOrder = mongoose.models.GroupOrder || mongoose.model('GroupOrder', groupOrderSchema);
