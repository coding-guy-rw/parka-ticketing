const express = require('express');
const Organization = require('../models/Organization');
const router = express.Router();

// Register organization
router.post('/register', async (req, res) => {
  try {
    const { organizationName, email, phoneNumber, password } = req.body;

    console.log('📝 Registration attempt for:', email);

    // Check if organization already exists
    const existingOrg = await Organization.findOne({ email });
    if (existingOrg) {
      return res.status(400).json({ message: 'Organization already exists with this email' });
    }

    // Create organization (planType will be set later)
    const organization = new Organization({
      organizationName,
      email,
      phoneNumber,
      password,
      registrationStep: 'initial'
    });

    await organization.save();
    console.log('✅ Organization created:', organization._id);

    // Store organization ID in session for plan selection
    req.session.organizationId = organization._id;
    req.session.organizationTemp = {
      name: organization.organizationName,
      email: organization.email
    };

    res.json({ 
      success: true, 
      message: 'Organization registered successfully',
      organizationId: organization._id,
      redirectTo: '/plan-selection'
    });
  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const organization = await Organization.findOne({ email });
    if (!organization || !(await organization.comparePassword(password))) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    if (organization.status === 'Inactive') {
      return res.status(400).json({ message: 'Account is inactive' });
    }

    // Check registration completion
    if (organization.registrationStep === 'initial' || !organization.planType) {
      // Redirect to plan selection if not completed
      req.session.organizationId = organization._id;
      return res.json({ 
        success: true, 
        message: 'Login successful - complete registration',
        redirectTo: '/plan-selection'
      });
    }

    // Check if lifetime plan user has paid
    if (organization.planType === 'lifetime' && organization.paymentStatus !== 'completed') {
      return res.json({ 
        success: true,
        message: 'Please complete your payment',
        redirectTo: '/payment'
      });
    }

    req.session.organizationId = organization._id;
    res.json({ 
      success: true, 
      message: 'Login successful', 
      redirectTo: '/dashboard' 
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true, message: 'Logout successful' });
});

// Check session
router.get('/check', (req, res) => {
  if (req.session.organizationId) {
    res.json({ loggedIn: true });
  } else {
    res.json({ loggedIn: false });
  }
});

// Check registration status
router.get('/check-status', async (req, res) => {
  if (!req.session.organizationId) {
    return res.json({ loggedIn: false });
  }

  try {
    const organization = await Organization.findById(req.session.organizationId)
      .select('organizationName email planType registrationStep');
    
    res.json({
      loggedIn: true,
      organization: organization,
      sessionId: req.session.organizationId
    });
  } catch (error) {
    res.json({ loggedIn: false, error: error.message });
  }
});

module.exports = router;