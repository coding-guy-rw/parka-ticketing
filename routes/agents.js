const express = require('express');
const Agent = require('../models/Agent');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

// Add agent
router.post('/', requireAuth, async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    // Check if agent already exists
    const existingAgent = await Agent.findOne({ email });
    if (existingAgent) {
      return res.status(400).json({ message: 'Agent already exists with this email' });
    }

    const agent = new Agent({
      name,
      email,
      password, // This will be automatically hashed by the pre-save middleware
      organizationId: req.session.organizationId
    });

    await agent.save();
    
    // Return agent without password
    const agentResponse = agent.toJSON();
    
    res.json({ 
      success: true, 
      message: 'Agent added successfully', 
      agent: agentResponse 
    });
  } catch (error) {
    console.error('❌ Add agent error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Get all agents for organization
router.get('/', requireAuth, async (req, res) => {
  try {
    const agents = await Agent.find({ organizationId: req.session.organizationId })
      .select('-password') // Exclude password from response
      .sort({ createdAt: -1 });

    res.json(agents);
  } catch (error) {
    console.error('❌ Get agents error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Update agent
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { name, email, status, password } = req.body;
    
    const agent = await Agent.findOne({ 
      _id: req.params.id, 
      organizationId: req.session.organizationId 
    });

    if (!agent) {
      return res.status(404).json({ message: 'Agent not found' });
    }

    // Update fields if provided
    if (name) agent.name = name;
    if (email) agent.email = email;
    if (status) agent.status = status;
    if (password) {
      if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters long' });
      }
      agent.password = password; // This will be hashed by pre-save middleware
    }

    await agent.save();
    
    // Return updated agent without password
    const updatedAgent = agent.toJSON();
    
    res.json({ 
      success: true, 
      message: 'Agent updated successfully', 
      agent: updatedAgent 
    });
  } catch (error) {
    console.error('❌ Update agent error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Delete agent
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const agent = await Agent.findOne({ 
      _id: req.params.id, 
      organizationId: req.session.organizationId 
    });

    if (!agent) {
      return res.status(404).json({ message: 'Agent not found' });
    }

    await Agent.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Agent deleted successfully' });
  } catch (error) {
    console.error('❌ Delete agent error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Agent login (for future agent panel)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const agent = await Agent.findOne({ email });
    if (!agent || !(await agent.comparePassword(password))) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    if (agent.status === 'Inactive') {
      return res.status(400).json({ message: 'Agent account is inactive' });
    }

    // Create session for agent (you might want different session for agents)
    req.session.agentId = agent._id;
    req.session.organizationId = agent.organizationId;
    req.session.userType = 'agent';

    res.json({ 
      success: true, 
      message: 'Login successful', 
      agent: agent.toJSON() 
    });
  } catch (error) {
    console.error('❌ Agent login error:', error);
    res.status(500).json({ message: error.message });
  }
});

// MOBILE APP LOGIN - For Swift App (Added this)
router.post('/mobile-login', async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('📱 Agent MOBILE login attempt:', email);

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ 
        success: false,
        message: 'Email and password are required' 
      });
    }

    const agent = await Agent.findOne({ email });
    if (!agent) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid email or password' 
      });
    }

    // Check password
    if (!(await agent.comparePassword(password))) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid email or password' 
      });
    }

    // Check if agent is active
    if (agent.status === 'Inactive') {
      return res.status(400).json({ 
        success: false,
        message: 'Your account has been deactivated. Contact your manager.' 
      });
    }

    console.log('✅ Agent MOBILE login successful:', agent.email);

    // Return agent data (without password)
    const agentResponse = agent.toJSON();
    
    res.json({ 
      success: true, 
      message: 'Mobile login successful', 
      agent: {
        id: agent._id,
        name: agent.name,
        email: agent.email,
        organizationId: agent.organizationId,
        status: agent.status
      }
      // No session creation for mobile apps - they handle auth locally
    });
    
  } catch (error) {
    console.error('❌ Agent MOBILE login error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during login' 
    });
  }
});

module.exports = router;