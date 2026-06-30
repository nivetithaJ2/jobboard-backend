const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    company: { type: String, required: true },
    location: { type: String, required: true },
    type: { type: String, enum: ['Full-time', 'Part-time', 'Contract', 'Internship'], default: 'Full-time' },
    salary: { type: String },
    description: { type: String, required: true },
    requirements: { type: String },
    employer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// Text index to support search
jobSchema.index({ title: 'text', company: 'text', location: 'text', description: 'text' });

module.exports = mongoose.model('Job', jobSchema);
