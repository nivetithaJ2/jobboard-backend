const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resumeUrl: { type: String, required: true },
    coverLetter: { type: String },
    status: { type: String, enum: ['Submitted', 'Reviewed', 'Rejected', 'Accepted'], default: 'Submitted' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Application', applicationSchema);
