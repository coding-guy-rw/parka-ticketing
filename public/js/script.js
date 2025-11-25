class ParkaTicketing {
    constructor() {
        this.apiBase = '/api';
        this.checkAuth();
    }

    async checkAuth() {
        try {
            const response = await fetch('/api/auth/check');
            const data = await response.json();
            
            if (data.loggedIn && window.location.pathname.includes('login.html')) {
                window.location.href = '/dashboard';
            }
        } catch (error) {
            console.error('Auth check failed:', error);
        }
    }

    async showAlert(message, type = 'info') {
        // Remove existing alerts
        document.querySelectorAll('.alert').forEach(alert => alert.remove());
        
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
        alertDiv.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        // Insert at the top of the container
        const container = document.querySelector('.container') || document.body;
        container.insertBefore(alertDiv, container.firstChild);
        
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.remove();
            }
        }, 5000);
    }

    // Registration
    async registerOrganization() {
        const form = document.getElementById('registerForm');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            console.log('📝 Registration form submitted');

            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Registering...';
            submitBtn.disabled = true;

            const formData = {
                organizationName: document.getElementById('organizationName').value,
                email: document.getElementById('email').value,
                phoneNumber: document.getElementById('phoneNumber').value,
                password: document.getElementById('password').value
            };

            try {
                console.log('🔄 Sending registration request...');
                const response = await fetch('/api/auth/register', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(formData)
                });

                console.log('📨 Response received:', response.status);
                const data = await response.json();
                console.log('📊 Response data:', data);

                if (data.success) {
                    console.log('✅ Registration successful, redirecting to plan selection...');
                    this.showAlert('Registration successful! Redirecting to plan selection...', 'success');
                    
                    // Redirect to plan selection page
                    setTimeout(() => {
                        window.location.href = data.redirectTo || '/plan-selection';
                    }, 1500);
                } else {
                    console.log('❌ Registration failed:', data.message);
                    this.showAlert(data.message, 'danger');
                }
            } catch (error) {
                console.error('💥 Registration error:', error);
                this.showAlert('Registration failed. Please try again.', 'danger');
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    // Plan Selection
    async selectPlan(planType) {
        console.log('📋 Selecting plan:', planType);
        
        try {
            const response = await fetch('/api/organizations/select-plan', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ planType })
            });

            const data = await response.json();
            console.log('📊 Plan selection response:', data);

            if (data.success) {
                this.showAlert(data.message, 'success');
                setTimeout(() => {
                    window.location.href = data.redirectTo;
                }, 1500);
            } else {
                this.showAlert(data.message, 'danger');
            }
        } catch (error) {
            console.error('💥 Plan selection error:', error);
            this.showAlert('Plan selection failed. Please try again.', 'danger');
        }
    }

    // Login
    async login() {
        const form = document.getElementById('loginForm');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Logging in...';
            submitBtn.disabled = true;

            const formData = {
                email: document.getElementById('email').value,
                password: document.getElementById('password').value
            };

            try {
                const response = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(formData)
                });

                const data = await response.json();
                console.log('📊 Login response:', data);

                if (data.success) {
                    this.showAlert(data.message, 'success');
                    setTimeout(() => {
                        window.location.href = data.redirectTo || '/dashboard';
                    }, 1500);
                } else {
                    this.showAlert(data.message, 'danger');
                }
            } catch (error) {
                console.error('💥 Login error:', error);
                this.showAlert('Login failed. Please try again.', 'danger');
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    // Dashboard functions
    async loadDashboardData() {
        await this.loadOrganizationInfo();
        await this.loadAgents();
        await this.loadTariff();
    }

    async loadOrganizationInfo() {
        try {
            const response = await fetch('/api/organizations/me');
            const org = await response.json();

            document.getElementById('orgName').textContent = org.organizationName;
            document.getElementById('planTypeDisplay').textContent = 
                org.planType === 'lifetime' ? 'Lifetime Plan' : 'Commission Plan';
        } catch (error) {
            console.error('Failed to load organization info:', error);
        }
    }

    async loadAgents() {
        try {
            const response = await fetch('/api/agents');
            const agents = await response.json();

            const agentsTable = document.getElementById('agentsTable');
            const agentCount = document.getElementById('agentCount');

            agentCount.textContent = agents.length;

            if (agents.length === 0) {
                agentsTable.innerHTML = '<tr><td colspan="5" class="text-center">No agents found</td></tr>';
                return;
            }

            agentsTable.innerHTML = agents.map(agent => `
                <tr>
                    <td>${agent.name}</td>
                    <td>${agent.email}</td>
                    <td>
                        <span class="badge ${agent.status === 'Active' ? 'bg-success' : 'bg-secondary'}">
                            ${agent.status}
                        </span>
                    </td>
                    <td>${new Date(agent.createdAt).toLocaleDateString()}</td>
                    <td>
                        <button class="btn btn-sm btn-danger" onclick="deleteAgent('${agent._id}')">
                            Delete
                        </button>
                    </td>
                </tr>
            `).join('');
        } catch (error) {
            console.error('Failed to load agents:', error);
        }
    }

    async addAgent() {
        const name = document.getElementById('agentName').value;
        const email = document.getElementById('agentEmail').value;
        const password = document.getElementById('agentPassword').value;

        try {
            const response = await fetch('/api/agents', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    },
                body: JSON.stringify({ name, email, password })
            });

            const data = await response.json();

            if (data.success) {
                this.showAlert('Agent added successfully!', 'success');
                document.getElementById('addAgentForm').reset();
                bootstrap.Modal.getInstance(document.getElementById('addAgentModal')).hide();
                this.loadAgents();
            } else {
                this.showAlert(data.message, 'danger');
            }
        } catch (error) {
            this.showAlert('Failed to add agent. Please try again.', 'danger');
        }
    }

    async deleteAgent(agentId) {
        if (!confirm('Are you sure you want to delete this agent?')) {
            return;
        }

        try {
            const response = await fetch(`/api/agents/${agentId}`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.success) {
                this.showAlert('Agent deleted successfully!', 'success');
                this.loadAgents();
            } else {
                this.showAlert(data.message, 'danger');
            }
        } catch (error) {
            this.showAlert('Failed to delete agent. Please try again.', 'danger');
        }
    }

    async loadTariff() {
        try {
            const response = await fetch('/api/tariff');
            const tariff = await response.json();

            const currentTariff = document.getElementById('currentTariff');
            const tariffDisplay = document.getElementById('tariffDisplay');

            if (tariff) {
                currentTariff.textContent = `$${tariff.amountPerHour}/hour`;
                tariffDisplay.textContent = `$${tariff.amountPerHour}/hr`;
                document.getElementById('amountPerHour').value = tariff.amountPerHour;
            } else {
                currentTariff.textContent = 'Not set';
                tariffDisplay.textContent = '$0/hr';
            }
        } catch (error) {
            console.error('Failed to load tariff:', error);
        }
    }

    async setTariff() {
        const form = document.getElementById('tariffForm');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const amountPerHour = parseFloat(document.getElementById('amountPerHour').value);

            try {
                const response = await fetch('/api/tariff', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ amountPerHour })
                });

                const data = await response.json();

                if (data.success) {
                    this.showAlert('Tariff set successfully!', 'success');
                    this.loadTariff();
                } else {
                    this.showAlert(data.message, 'danger');
                }
            } catch (error) {
                this.showAlert('Failed to set tariff. Please try again.', 'danger');
            }
        });
    }

    // Navigation
    showSection(sectionName) {
        // Hide all sections
        document.querySelectorAll('.dashboard-section').forEach(section => {
            section.style.display = 'none';
        });

        // Show selected section
        document.getElementById(`${sectionName}-section`).style.display = 'block';

        // Update active nav link
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        event.target.classList.add('active');
    }

    // Logout
    async logout() {
        try {
            await fetch('/api/auth/logout', { method: 'POST' });
            window.location.href = '/';
        } catch (error) {
            console.error('Logout failed:', error);
        }
    }
}

// Global functions for HTML onclick events
function selectPlan(planType) {
    parka.selectPlan(planType);
}

function goBackToPlan() {
    window.location.href = '/plan-selection';
}

function showSection(sectionName) {
    parka.showSection(sectionName);
}

function addAgent() {
    parka.addAgent();
}

function deleteAgent(agentId) {
    parka.deleteAgent(agentId);
}

function logout() {
    parka.logout();
}

// Initialize the application
const parka = new ParkaTicketing();

// Initialize based on current page
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Parka Ticketing initialized on:', window.location.pathname);
    
    if (document.getElementById('registerForm')) {
        parka.registerOrganization();
    }

    if (document.getElementById('loginForm')) {
        parka.login();
    }

    if (document.getElementById('tariffForm')) {
        parka.setTariff();
    }

    if (window.location.pathname === '/dashboard' || 
        window.location.pathname.includes('dashboard.html')) {
        parka.loadDashboardData();
    }
});