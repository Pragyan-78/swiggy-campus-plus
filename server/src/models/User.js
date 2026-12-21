import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    avatar: { type: String, default: '' },
    provider: { type: String, enum: ['google', 'github', 'swiggy-oauth', 'demo'], default: 'demo' },
    providerId: { type: String, default: '' },
    campus: { type: String, default: 'IIT Campus — Sector 4' },
    hostel: { type: String, default: 'Aravali Hostel, Block C' },
    room: { type: String, default: '204' },
    role: { type: String, enum: ['student', 'admin'], default: 'student' },
    preferences: {
      diet: { type: String, enum: ['all', 'veg', 'egg', 'non-veg'], default: 'veg' },
      dailyBudget: { type: Number, default: 120 },
      highProtein: { type: Boolean, default: false },
      spiceLevel: { type: String, enum: ['mild', 'medium', 'spicy'], default: 'medium' },
      favoriteCuisines: { type: [String], default: ['North Indian', 'South Indian', 'Bowls'] },
      allergies: { type: [String], default: [] },
    },
    swiggyLinked: { type: Boolean, default: false },
    totalSavings: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
