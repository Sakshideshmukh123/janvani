import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { LANGUAGES, ROLES } from '../config/constants.js';

const BCRYPT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 120,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address'],
    },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.CITIZEN, index: true },
    preferredLanguage: { type: String, enum: LANGUAGES, default: 'en' },
    // Mobile number in E.164 (e.g. +919876543210). Text messages are sent only when smsOptIn is true.
    phone: { type: String, trim: true, match: [/^\+[1-9]\d{7,14}$/, 'Invalid phone number'] },
    smsOptIn: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true },
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, BCRYPT_ROUNDS);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    preferredLanguage: this.preferredLanguage,
    phone: this.phone ?? null,
    smsOptIn: Boolean(this.smsOptIn),
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
