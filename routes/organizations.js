const express = require('express');
const Organization = require('../models/Organization');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

// Select plan type
router.post('/select-plan', requireAuth, async (req, res) => {
  try {
    const { planType } = req.body;
    console.log('📋 Plan selection:', planType, 'for organization:', req.session.organizationId);

    const organization = await Organization.findById(req.session.organizationId);

    if (!organization) {
      return res.status(404).json({ message: 'Organization not found' });
    }

    // Update organization with plan type
    organization.planType = planType;
    organization.registrationStep = 'plan_selected';
    
    // If commission plan, mark registration as completed
    if (planType === 'commission') {
      organization.registrationStep = 'completed';
      organization.paymentStatus = 'completed';
    }

    await organization.save();
    console.log('✅ Plan selected successfully for:', organization.email);

    if (planType === 'commission') {
      res.json({ 
        success: true, 
        message: 'Commission plan selected! Redirecting to dashboard...', 
        redirectTo: '/dashboard' 
      });
    } else {
      res.json({ 
        success: true, 
        message: 'Lifetime plan selected! Redirecting to payment...', 
        redirectTo: '/payment' 
      });
    }
  } catch (error) {
    console.error('❌ Plan selection error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Complete payment (for lifetime plan)
router.post('/complete-payment', requireAuth, async (req, res) => {
  try {
    const organization = await Organization.findById(req.session.organizationId);
    
    if (!organization) {
      return res.status(404).json({ message: 'Organization not found' });
    }

    organization.paymentStatus = 'completed';
    organization.registrationStep = 'completed';
    await organization.save();

    console.log('✅ Payment completed for:', organization.email);

    res.json({ 
      success: true, 
      message: 'Payment completed successfully!', 
      redirectTo: '/dashboard' 
    });
  } catch (error) {
    console.error('❌ Payment completion error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Get organization data
router.get('/me', requireAuth, async (req, res) => {
  try {
    const organization = await Organization.findById(req.session.organizationId)
      .select('-password');
    
    if (!organization) {
      return res.status(404).json({ message: 'Organization not found' });
    }

    res.json(organization);
  } catch (error) {
    console.error('❌ Get organization error:', error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;