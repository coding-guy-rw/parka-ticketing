const express = require('express');
const Tariff = require('../models/Tariff');
const Organization = require('../models/Organization');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

// Set tariff
router.post('/', requireAuth, async (req, res) => {
  try {
    const { amountPerHour } = req.body;

    // Update or create tariff
    let tariff = await Tariff.findOne({ organizationId: req.session.organizationId });
    
    if (tariff) {
      tariff.amountPerHour = amountPerHour;
    } else {
      tariff = new Tariff({
        organizationId: req.session.organizationId,
        amountPerHour
      });
    }

    await tariff.save();

    // Also update organization's tariff field
    await Organization.findByIdAndUpdate(req.session.organizationId, {
      tariff: amountPerHour
    });

    res.json({ success: true, message: 'Tariff set successfully', tariff });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get tariff
router.get('/', requireAuth, async (req, res) => {
  try {
    const tariff = await Tariff.findOne({ organizationId: req.session.organizationId });
    res.json(tariff);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;