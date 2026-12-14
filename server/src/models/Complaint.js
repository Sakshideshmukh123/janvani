import mongoose from 'mongoose';
import {
  DUPLICATE_STATUS,
  LANGUAGES,
  PRIORITIES,
  RISK_LEVELS,
  SEVERITY_LEVELS,
  STATUSES,
} from '../config/constants.js';
import { DEPARTMENT_CODES } from '../config/departments.js';

const { Schema } = mongoose;

const statusHistorySchema = new Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    note: { type: String, trim: true, maxlength: 500 },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    changedByRole: { type: String, enum: ['citizen', 'admin', 'system'] },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const duplicateReferenceSchema = new Schema(
  {
    complaint: { type: Schema.Types.ObjectId, ref: 'Complaint', required: true },
    complaintId: { type: String, required: true },
    score: { type: Number, min: 0, max: 1 },
    distanceMeters: { type: Number },
    reasons: [{ type: String }],
  },
  { _id: false },
);

const pointSchema = new Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: {
      type: [Number],
      validate: {
        validator: (v) => v.length === 2 && Math.abs(v[0]) <= 180 && Math.abs(v[1]) <= 90,
        message: 'Coordinates must be [lng, lat]',
      },
    },
  },
  { _id: false },
);

const complaintSchema = new Schema(
  {
    complaintId: { type: String, required: true, unique: true },
    citizenId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    // What the citizen gave us. The original text is never modified.
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    originalLanguage: { type: String, enum: [...LANGUAGES, 'other'], required: true },
    inputMode: { type: String, enum: ['text', 'voice'], default: 'text' },
    locality: { type: String, required: true, trim: true, maxlength: 100 },
    localityKey: { type: String, required: true, index: true },
    landmark: { type: String, trim: true, maxlength: 150 },
    location: { type: pointSchema, default: undefined },
    imageUrl: { type: String },

    // AI analysis output (validated on the server before it is stored).
    translatedSummary: {
      en: { type: String, maxlength: 600 },
      mr: { type: String, maxlength: 600 },
      hi: { type: String, maxlength: 600 },
    },
    problemDescription: { type: String, maxlength: 600 },
    category: { type: String, required: true },
    department: { type: String, enum: [...DEPARTMENT_CODES, null], default: null },
    departmentSource: { type: String, enum: ['ai', 'admin'], default: 'ai' },
    priority: { type: String, enum: PRIORITIES, required: true },
    priorityScore: { type: Number },
    severity: { type: String, enum: SEVERITY_LEVELS, required: true },
    safetyRisk: { type: String, enum: RISK_LEVELS, required: true },
    reportedDuration: {
      text: { type: String },
      days: { type: Number },
    },
    extracted: {
      locality: { type: String },
      landmark: { type: String },
    },
    suggestedAction: {
      en: { type: String },
      mr: { type: String },
      hi: { type: String },
    },
    needsManualReview: { type: Boolean, default: false },
    aiExplanation: { type: Schema.Types.Mixed, required: true },

    // Workflow
    status: { type: String, enum: STATUSES, default: 'submitted' },
    statusHistory: { type: [statusHistorySchema], default: [] },
    resolvedAt: { type: Date },

    // Duplicate handling
    duplicateReferences: { type: [duplicateReferenceSchema], default: [] },
    duplicateStatus: { type: String, enum: DUPLICATE_STATUS, default: 'none' },
    mergedInto: { type: Schema.Types.ObjectId, ref: 'Complaint' },
    mergedIntoComplaintId: { type: String },

    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

complaintSchema.index({ status: 1, priority: 1, createdAt: -1 });
complaintSchema.index({ department: 1, status: 1, createdAt: -1 });
complaintSchema.index({ category: 1, localityKey: 1, createdAt: -1 });
complaintSchema.index({ location: '2dsphere' }, { sparse: true });
complaintSchema.index({ 'duplicateReferences.complaint': 1 });
complaintSchema.index({ mergedInto: 1 });

export const Complaint = mongoose.model('Complaint', complaintSchema);
