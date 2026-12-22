import mongoose from 'mongoose';

export const STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'];

const applicationSchema = new mongoose.Schema(
  {
    // Every application belongs to exactly one user; all queries are scoped by this field.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: true, trim: true, maxlength: 100 },
    role: { type: String, required: true, trim: true, maxlength: 100 },
    status: { type: String, enum: STATUSES, default: 'applied' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    jobUrl: { type: String, trim: true, default: '' },
    salary: { type: String, trim: true, maxlength: 50, default: '' },
    appliedDate: { type: Date, default: Date.now },
    followUpDate: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  { timestamps: true }
);

// Lives on the model rather than in zod because a partial update may send only one
// of the two dates. Compares calendar days, so a same-day follow-up is allowed.
applicationSchema.pre('validate', function checkFollowUpDate() {
  if (!this.isModified('appliedDate') && !this.isModified('followUpDate')) return;
  if (!this.appliedDate || !this.followUpDate) return;
  const day = (d) => d.toISOString().slice(0, 10);
  if (day(this.followUpDate) < day(this.appliedDate)) {
    this.invalidate('followUpDate', 'Follow-up cannot be before the applied date');
  }
});

// Speeds up the most common query: "my applications, filtered by status, newest first".
applicationSchema.index({ user: 1, status: 1, appliedDate: -1 });

applicationSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Application', applicationSchema);
