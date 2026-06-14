/* ============================================
   API Client - CommunityHub
   ============================================ */

const API_BASE = '/api';

class APIClient {
  constructor() {
    this.token = localStorage.getItem('ch_token');
  }

  setToken(token) {
    this.token = token;
    if (token) localStorage.setItem('ch_token', token);
    else localStorage.removeItem('ch_token');
  }

  getHeaders(isFormData = false) {
    const h = { 'Authorization': `Bearer ${this.token}` };
    if (!isFormData) h['Content-Type'] = 'application/json';
    return h;
  }

  async request(method, endpoint, body = null) {
    const opts = { method, headers: this.getHeaders() };
    if (body) opts.body = JSON.stringify(body);
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, opts);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Request failed');
      return data;
    } catch (err) {
      if (err.message === 'Not authorized' || err.message === 'Token invalid or expired') {
        this.logout();
      }
      throw err;
    }
  }

  get(endpoint) { return this.request('GET', endpoint); }
  post(endpoint, body) { return this.request('POST', endpoint, body); }
  patch(endpoint, body) { return this.request('PATCH', endpoint, body); }
  delete(endpoint) { return this.request('DELETE', endpoint); }

  logout() {
    this.setToken(null);
    localStorage.removeItem('ch_user');
    window.location.href = '/index.html';
  }

  // ─── AUTH ───
  sendOTP(email, name) { return this.post('/auth/send-otp', { email, name }); }
  registerResident(data) { return this.post('/auth/register/resident', data); }
  registerSecurity(data) { return this.post('/auth/register/security', data); }
  login(email, password) { return this.post('/auth/login', { email, password }); }
  getMe() { return this.get('/auth/me'); }

  // ─── VISITORS ───
  addVisitor(data) { return this.post('/visitors', data); }
  getVisitors(params = {}) {
    const q = new URLSearchParams(params).toString();
    return this.get(`/visitors${q ? '?' + q : ''}`);
  }
  updateVisitorStatus(id, status) { return this.patch(`/visitors/${id}/status`, { status }); }
  getVisitorStats() { return this.get('/visitors/stats'); }

  // ─── COMPLAINTS ───
  createComplaint(data) { return this.post('/complaints', data); }
  getComplaints(params = {}) {
    const q = new URLSearchParams(params).toString();
    return this.get(`/complaints${q ? '?' + q : ''}`);
  }
  updateComplaint(id, data) { return this.patch(`/complaints/${id}`, data); }
  getComplaintStats() { return this.get('/complaints/stats'); }

  // ─── PAYMENTS ───
  getCurrentBill() { return this.get('/payments/current'); }
  payBill(id) { return this.post(`/payments/${id}/pay`); }
  getPaymentHistory() { return this.get('/payments/history'); }
  getAdminPayments() { return this.get('/payments/admin'); }
  generateMonthlyBills() { return this.post('/payments/generate'); }

  // ─── NOTIFICATIONS ───
  getNotifications() { return this.get('/notifications'); }
  markNotificationsRead() { return this.patch('/notifications/mark-read'); }

  // ─── ADMIN ───
  getAdminStats() { return this.get('/admin/stats'); }
  getResidents() { return this.get('/admin/residents'); }
  toggleResident(id) { return this.patch(`/admin/residents/${id}/toggle`); }
}

const api = new APIClient();

// ─── HELPERS ───
function getUser() {
  try { return JSON.parse(localStorage.getItem('ch_user')); } catch { return null; }
}

function setUser(user) {
  localStorage.setItem('ch_user', JSON.stringify(user));
}

function requireAuth(expectedRole = null) {
  const user = getUser();
  const token = localStorage.getItem('ch_token');
  if (!user || !token) {
    window.location.href = '/index.html';
    return null;
  }
  if (expectedRole && user.role !== expectedRole) {
    window.location.href = '/index.html';
    return null;
  }
  api.setToken(token);
  return user;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function statusBadge(status) {
  const map = {
    approved: 'success', pending: 'warning', rejected: 'danger',
    open: 'danger', assigned: 'info', in_progress: 'warning', resolved: 'success',
    paid: 'success', unpaid: 'danger'
  };
  const cls = map[status] || 'neutral';
  return `<span class="badge badge-${cls}">${status?.replace('_', ' ')}</span>`;
}

function priorityBadge(p) {
  const map = { low: 'neutral', medium: 'warning', high: 'danger' };
  return `<span class="badge badge-${map[p] || 'neutral'}">${p}</span>`;
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}
