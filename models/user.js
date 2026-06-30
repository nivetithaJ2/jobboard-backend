const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['employer', 'candidate'], required: true },
    companyName: { type: String }, // employer only
    resumeUrl: { type: String }, // candidate only
    skills: [{ type: String }], // candidate only
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
