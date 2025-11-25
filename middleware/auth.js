const Organization = require('../models/Organization');

const requireAuth = (req, res, next) => {
  if (!req.session.organizationId) {
    return res.redirect('/login.html');
  }
  next();
};

const attachOrganization = async (req, res, next) => {
  if (req.session.organizationId) {
    try {
      const organization = await Organization.findById(req.session.organizationId);
      req.organization = organization;
    } catch (error) {
      console.error('Error attaching organization:', error);
    }
  }
  next();
};

module.exports = { requireAuth, attachOrganization };