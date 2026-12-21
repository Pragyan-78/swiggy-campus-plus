import mongoose from 'mongoose';

const pauseWindowSchema = new mongoose.Schema(
  {
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    days: { type: Number, required: true },
    reason: { type: String, default: 'Holiday / Semester Break' },
  },
  { _id: true }
);

const redemptionSchema = new mongoose.Schema(
  {
    mealSlot: { type: String, enum: ['lunch', 'dinner'], required: true },
    itemName: { type: String, required: true },
    restaurantName: { type: String, required: true },
    redeemedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['scheduled', 'delivered'], default: 'scheduled' },
  },
  { _id: true }
);

const subscriptionSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    planId: { type: String, required: true },
    planName: { type: String, required: true },
    cadence: { type: String, enum: ['weekly', 'monthly', 'vacation'], default: 'monthly' },
    pricePaid: { type: Number, required: true },
    totalMeals: { type: Number, required: true },
    mealsRemaining: { type: Number, required: true },
    status: { type: String, enum: ['active', 'paused', 'expired'], default: 'active' },
    dietPreference: { type: String, enum: ['veg', 'egg', 'non-veg'], default: 'veg' },
    preferredLunchTime: { type: String, default: '13:00' },
    preferredDinnerTime: { type: String, default: '20:30' },
    vacationMode: { type: Boolean, default: false },
    hostelStayConfirmed: { type: Boolean, default: false },
    startDate: { type: Date, required: true },
    validUntil: { type: Date, required: true },
    pauseHistory: { type: [pauseWindowSchema], default: [] },
    redemptions: { type: [redemptionSchema], default: [] },
  },
  { timestamps: true }
);

export const Subscription = mongoose.models.Subscription || mongoose.model('Subscription', subscriptionSchema);
