import mongoose from 'mongoose';
import { DEPARTMENT_CODES } from '../config/departments.js';

const departmentSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, enum: DEPARTMENT_CODES },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 400, default: '' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Department = mongoose.model('Department', departmentSchema);
