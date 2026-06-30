const express = require('express');
const multer = require('multer');
const path = require('path');
const Application = require('../models/Application');
const Job = require('../models/Job');
const User = require('../models/User');
const sendEmail = require('../config/email');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

// Multer setup for resume uploads (stored locally in /uploads)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only PDF or Word documents are allowed'));
  },
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
});

// @route POST /api/applications/:jobId - candidate applies to a job
router.post(
  '/:jobId',
  protect,
  requireRole('candidate'),
  upload.single('resume'),
  async (req, res) => {
    try {
      const job = await Job.findById(req.params.jobId).populate('employer');
      if (!job) return res.status(404).json({ message: 'Job not found' });
      if (!req.file) return res.status(400).json({ message: 'Resume file is required' });

      const application = await Application.create({
        job: job._id,
        candidate: req.user.id,
        resumeUrl: `/uploads/${req.file.filename}`,
        coverLetter: req.body.coverLetter,
      });

      const candidate = await User.findById(req.user.id);

      // Notify candidate
      sendEmail(
        candidate.email,
        'Application Submitted',
        `Hi ${candidate.name}, your application for "${job.title}" at ${job.company} was submitted successfully.`
      );

      // Notify employer
      sendEmail(
        job.employer.email,
        'New Job Application Received',
        `${candidate.name} applied for your job posting "${job.title}".`
      );

      res.status(201).json(application);
    } catch (err) {
      res.status(500).json({ message: 'Server error', error: err.message });
    }
  }
);

// @route GET /api/applications/mine - candidate's own applications
router.get('/mine', protect, requireRole('candidate'), async (req, res) => {
  try {
    const applications = await Application.find({ candidate: req.user.id })
      .populate('job', 'title company location')
      .sort({ createdAt: -1 });
    res.json(applications);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// @route GET /api/applications/job/:jobId - employer views applicants for a job
router.get('/job/:jobId', protect, requireRole('employer'), async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.employer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    const applications = await Application.find({ job: req.params.jobId }).populate(
      'candidate',
      'name email skills resumeUrl'
    );
    res.json(applications);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// @route PUT /api/applications/:id/status - employer updates application status
router.put('/:id/status', protect, requireRole('employer'), async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('job')
      .populate('candidate');

    if (!application) return res.status(404).json({ message: 'Application not found' });
    if (application.job.employer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    application.status = req.body.status;
    await application.save();

    // Notify candidate of status update
    sendEmail(
      application.candidate.email,
      'Application Status Updated',
      `Your application for "${application.job.title}" is now: ${application.status}.`
    );

    res.json(application);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
