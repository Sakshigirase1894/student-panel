// Application data management
let applications = [];
let editingId = null;

// DOM elements
const form = document.getElementById('applicationForm');
const applicationsBody = document.getElementById('applicationsBody');
const noApplications = document.getElementById('noApplications');
const modal = document.getElementById('detailsModal');
const modalContent = document.getElementById('modalContent');
const closeModal = document.querySelector('.close');
const cancelBtn = document.getElementById('cancelBtn');

// Filter elements
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const typeFilter = document.getElementById('typeFilter');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    loadApplications();
    updateDashboard();
    renderApplications();
    
    // Event listeners
    form.addEventListener('submit', handleSubmit);
    cancelBtn.addEventListener('click', resetForm);
    closeModal.addEventListener('click', closeModalHandler);
    searchInput.addEventListener('input', filterApplications);
    statusFilter.addEventListener('change', filterApplications);
    typeFilter.addEventListener('change', filterApplications);
    
    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target === modal) {
            closeModalHandler();
        }
    });
});

// Load applications from localStorage
function loadApplications() {
    const stored = localStorage.getItem('internshipApplications');
    if (stored) {
        applications = JSON.parse(stored);
    }
}

// Save applications to localStorage
function saveApplications() {
    localStorage.setItem('internshipApplications', JSON.stringify(applications));
}

// Handle form submission
function handleSubmit(e) {
    e.preventDefault();
    
    const formData = {
        id: editingId || Date.now().toString(),
        company: document.getElementById('company').value.trim(),
        role: document.getElementById('role').value.trim(),
        type: document.getElementById('type').value,
        location: document.getElementById('location').value.trim(),
        stipend: document.getElementById('stipend').value.trim(),
        deadline: document.getElementById('deadline').value,
        status: document.getElementById('status').value,
        notes: document.getElementById('notes').value.trim(),
        createdAt: editingId ? 
            applications.find(app => app.id === editingId).createdAt : 
            new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        reflection: editingId ? 
            applications.find(app => app.id === editingId).reflection || {} : {}
    };
    
    if (editingId) {
        // Update existing application
        const index = applications.findIndex(app => app.id === editingId);
        applications[index] = formData;
        editingId = null;
        cancelBtn.style.display = 'none';
    } else {
        // Add new application
        applications.push(formData);
    }
    
    saveApplications();
    updateDashboard();
    renderApplications();
    resetForm();
    
    // Show success message
    showMessage(editingId ? 'Application updated successfully!' : 'Application added successfully!');
}

// Reset form
function resetForm() {
    form.reset();
    editingId = null;
    cancelBtn.style.display = 'none';
}

// Update dashboard statistics
function updateDashboard() {
    const totalApps = applications.length;
    const selectedApps = applications.filter(app => app.status === 'selected').length;
    const rejectedApps = applications.filter(app => app.status === 'rejected').length;
    const inProgressApps = applications.filter(app => 
        ['applied', 'online-test', 'interview'].includes(app.status)
    ).length;
    
    document.getElementById('totalApps').textContent = totalApps;
    document.getElementById('selectedApps').textContent = selectedApps;
    document.getElementById('rejectedApps').textContent = rejectedApps;
    document.getElementById('inProgressApps').textContent = inProgressApps;
}

// Render applications table
function renderApplications(filteredApps = null) {
    const appsToRender = filteredApps || applications;
    
    if (appsToRender.length === 0) {
        applicationsBody.innerHTML = '';
        noApplications.style.display = 'block';
        return;
    }
    
    noApplications.style.display = 'none';
    
    applicationsBody.innerHTML = appsToRender.map(app => `
        <tr>
            <td><strong>${escapeHtml(app.company)}</strong></td>
            <td>${escapeHtml(app.role)}</td>
            <td>${app.type === 'internship' ? '🎓 Internship' : '💼 Placement'}</td>
            <td><span class="status-badge status-${app.status}">${getStatusText(app.status)}</span></td>
            <td>${formatDate(app.deadline)}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn-action btn-view" onclick="viewApplication('${app.id}')">View</button>
                    <button class="btn-action btn-edit" onclick="editApplication('${app.id}')">Edit</button>
                    <button class="btn-action btn-delete" onclick="deleteApplication('${app.id}')">Delete</button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Filter applications
function filterApplications() {
    const searchTerm = searchInput.value.toLowerCase();
    const statusValue = statusFilter.value;
    const typeValue = typeFilter.value;
    
    const filtered = applications.filter(app => {
        const matchesSearch = app.company.toLowerCase().includes(searchTerm) ||
                            app.role.toLowerCase().includes(searchTerm);
        const matchesStatus = !statusValue || app.status === statusValue;
        const matchesType = !typeValue || app.type === typeValue;
        
        return matchesSearch && matchesStatus && matchesType;
    });
    
    renderApplications(filtered);
}

// View application details
function viewApplication(id) {
    const app = applications.find(a => a.id === id);
    if (!app) return;
    
    modalContent.innerHTML = `
        <div class="detail-group">
            <label>Company</label>
            <p>${escapeHtml(app.company)}</p>
        </div>
        <div class="detail-group">
            <label>Role</label>
            <p>${escapeHtml(app.role)}</p>
        </div>
        <div class="detail-group">
            <label>Type</label>
            <p>${app.type === 'internship' ? '🎓 Internship' : '💼 Placement'}</p>
        </div>
        <div class="detail-group">
            <label>Location</label>
            <p>${app.location || 'Not specified'}</p>
        </div>
        <div class="detail-group">
            <label>Stipend/CTC</label>
            <p>${app.stipend || 'Not specified'}</p>
        </div>
        <div class="detail-group">
            <label>Application Deadline</label>
            <p>${formatDate(app.deadline)}</p>
        </div>
        <div class="detail-group">
            <label>Current Status</label>
            <p><span class="status-badge status-${app.status}">${getStatusText(app.status)}</span></p>
        </div>
        <div class="detail-group">
            <label>Notes</label>
            <p>${app.notes || 'No notes'}</p>
        </div>
        
        <div class="reflection-section">
            <h3>Interview Reflection</h3>
            <div class="detail-group">
                <label>Rounds Attended</label>
                <input type="text" id="rounds" value="${app.reflection?.rounds || ''}" placeholder="e.g., 3 rounds (Technical, HR, Managerial)">
            </div>
            <div class="detail-group">
                <label>Questions Asked</label>
                <textarea id="questions" rows="4" placeholder="What questions were asked in the interview?">${app.reflection?.questions || ''}</textarea>
            </div>
            <div class="detail-group">
                <label>What Went Well</label>
                <textarea id="whatWentWell" rows="3" placeholder="What went well in the interview?">${app.reflection?.whatWentWell || ''}</textarea>
            </div>
            <div class="detail-group">
                <label>What to Improve</label>
                <textarea id="whatToImprove" rows="3" placeholder="What could be improved for next time?">${app.reflection?.whatToImprove || ''}</textarea>
            </div>
            <button class="btn-primary" onclick="saveReflection('${app.id}')">Save Reflection</button>
        </div>
    `;
    
    modal.style.display = 'block';
}

// Save reflection
function saveReflection(id) {
    const app = applications.find(a => a.id === id);
    if (!app) return;
    
    app.reflection = {
        rounds: document.getElementById('rounds').value.trim(),
        questions: document.getElementById('questions').value.trim(),
        whatWentWell: document.getElementById('whatWentWell').value.trim(),
        whatToImprove: document.getElementById('whatToImprove').value.trim()
    };
    
    app.updatedAt = new Date().toISOString();
    saveApplications();
    showMessage('Reflection saved successfully!');
}

// Edit application
function editApplication(id) {
    const app = applications.find(a => a.id === id);
    if (!app) return;
    
    // Fill form with application data
    document.getElementById('company').value = app.company;
    document.getElementById('role').value = app.role;
    document.getElementById('type').value = app.type;
    document.getElementById('location').value = app.location || '';
    document.getElementById('stipend').value = app.stipend || '';
    document.getElementById('deadline').value = app.deadline;
    document.getElementById('status').value = app.status;
    document.getElementById('notes').value = app.notes || '';
    
    editingId = id;
    cancelBtn.style.display = 'inline-block';
    
    // Scroll to form
    document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
}

// Delete application
function deleteApplication(id) {
    if (confirm('Are you sure you want to delete this application?')) {
        applications = applications.filter(app => app.id !== id);
        saveApplications();
        updateDashboard();
        renderApplications();
        showMessage('Application deleted successfully!');
    }
}

// Close modal
function closeModalHandler() {
    modal.style.display = 'none';
}

// Utility functions
function getStatusText(status) {
    const statusMap = {
        'applied': 'Applied',
        'online-test': 'Online Test',
        'interview': 'Interview',
        'selected': 'Selected',
        'rejected': 'Rejected'
    };
    return statusMap[status] || status;
}

function formatDate(dateString) {
    if (!dateString) return 'Not set';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showMessage(message) {
    // Create a simple toast notification
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #10b981;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 2000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(toast);
        }, 300);
    }, 3000);
}

// Add fadeOut animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: translateX(0); }
        to { opacity: 0; transform: translateX(100px); }
    }
`;
document.head.appendChild(style);
