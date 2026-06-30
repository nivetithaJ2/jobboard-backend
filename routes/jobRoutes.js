const express = require('express');
const Job = require('../models/Job');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

// @route GET /api/jobs?search=&location=&type=
// Public - list jobs with optional search/filter
router.get('/', async (req, res) => {
  try {
    const { search, location, type } = req.query;
    const query = {};

    if (search) {
      query.$text = { $search: search };
    }
    if (location) {
      query.location = { $regex: location, $options: 'i' };
    }
    if (type) {
      query.type = type;
    }

    const jobs = await Job.find(query).sort({ createdAt: -1 }).populate('employer', 'companyName name');
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// @route GET /api/jobs/:id
router.get('/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate('employer', 'companyName name email');
    if (!job) return res.status(404).json({ message: 'Job not found' });
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// @route POST /api/jobs - employer only
router.post('/', protect, requireRole('employer'), async (req, res) => {
  try {
    const { title, company, location, type, salary, description, requirements } = req.body;
    const job = await Job.create({
      title,
      company,
      location,
      type,
      salary,
      description,
      requirements,
      employer: req.user.id,
    });
    res.status(201).json(job);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// @route GET /api/jobs/employer/mine - jobs posted by logged-in employer
router.get('/employer/mine', protect, requireRole('employer'), async (req, res) => {
  try {
    const jobs = await Job.find({ employer: req.user.id }).sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// @route PUT /api/jobs/:id - employer only, must own job
router.put('/:id', protect, requireRole('employer'), async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.employer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to edit this job' });
    }
    Object.assign(job, req.body);
    await job.save();
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// @route DELETE /api/jobs/:id
router.delete('/:id', protect, requireRole('employer'), async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.employer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this job' });
    }
    await job.deleteOne();
    res.json({ message: 'Job removed' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
