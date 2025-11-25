const express = require('express');
const Agent = require('../models/Agent');
const router = express.Router();

// Agent Login - dedicated endpoint for Swift app
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('📱 Agent mobile login attempt for:', email);

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ 
        success: false,
        message: 'Email and password are required' 
      });
    }

    // Find agent by email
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

    console.log('✅ Agent mobile login successful:', agent.email);

    // Return agent data (without password)
    const agentResponse = agent.toJSON();
    
    res.json({ 
      success: true, 
      message: 'Login successful', 
      agent: {
        id: agent._id,
        name: agent.name,
        email: agent.email,
        organizationId: agent.organizationId,
        status: agent.status
      },
      // For Swift app session management
      session: {
        agentId: agent._id,
        organizationId: agent.organizationId,
        userType: 'agent'
      }
    });
    
  } catch (error) {
    console.error('❌ Agent mobile login error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during login' 
    });
  }
});

// Check agent session/status
router.get('/check-session', async (req, res) => {
  try {
    const { agentId } = req.query;

    if (!agentId) {
      return res.json({ 
        success: false,
        loggedIn: false 
      });
    }

    const agent = await Agent.findById(agentId).select('-password');
    
    if (!agent || agent.status === 'Inactive') {
      return res.json({ 
        success: false,
        loggedIn: false 
      });
    }

    res.json({
      success: true,
      loggedIn: true,
      agent: {
        id: agent._id,
        name: agent.name,
        email: agent.email,
        organizationId: agent.organizationId
      }
    });
  } catch (error) {
    console.error('❌ Check session error:', error);
    res.json({ 
      success: false,
      loggedIn: false 
    });
  }
});

module.exports = router;