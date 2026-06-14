/* ============================================
   UI Helpers - Toast, Modal, Sidebar
   ============================================ */

// ─── TOAST ───
const toastContainer = document.createElement('div');
toastContainer.className = 'toast-container';
document.body.appendChild(toastContainer);

function showToast(title, message = '', type = 'info', duration = 4000) {
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type]}</span>
    <div class="flex-1">
      <div class="toast-title">${title}</div>
      ${message ? `<div class="toast-msg">${message}</div>` : ''}
    </div>
    <span class="toast-close" onclick="this.closest('.toast').remove()">✕</span>
  `;
  toastContainer.appendChild(toast);
  requestAnimationFrame(() => { setTimeout(() => toast.classList.add('show'), 10); });
  setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 400); }, duration);
}

// ─── MODAL ───
function openModal(id) {
  const overlay = document.getElementById(id);
  if (overlay) overlay.classList.add('open');
}

function closeModal(id) {
  const overlay = document.getElementById(id);
  if (overlay) overlay.classList.remove('open');
}

// Close modal on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
  if (e.target.dataset.modalClose) {
    closeModal(e.target.dataset.modalClose);
  }
});

// ─── SIDEBAR MOBILE TOGGLE ───
function initSidebarToggle() {
  const toggle = document.getElementById('sidebarToggle');
  const sidebar = document.querySelector('.sidebar');
  if (!toggle || !sidebar) return;
  toggle.addEventListener('click', () => sidebar.classList.toggle('open'));
  document.addEventListener('click', (e) => {
    if (!sidebar.contains(e.target) && !toggle.contains(e.target)) {
      sidebar.classList.remove('open');
    }
  });
}

// ─── NOTIFICATION PANEL ───
function initNotifPanel() {
  const btn = document.getElementById('notifBtn');
  const panel = document.getElementById('notifPanel');
  if (!btn || !panel) return;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    panel.classList.toggle('open');
    if (panel.classList.contains('open')) loadNotifications();
  });
  document.addEventListener('click', (e) => {
    if (!panel.contains(e.target) && e.target !== btn) panel.classList.remove('open');
  });
}

async function loadNotifications() {
  const panel = document.getElementById('notifPanel');
  const list = document.getElementById('notifList');
  const badge = document.getElementById('notifBadge');
  if (!list) return;
  try {
    const data = await api.getNotifications();
    if (badge) {
      badge.style.display = data.unreadCount > 0 ? 'block' : 'none';
    }
    if (data.notifications.length === 0) {
      list.innerHTML = `<div class="empty-state" style="padding:32px 20px"><div class="empty-icon">🔔</div><p>No notifications yet</p></div>`;
      return;
    }
    list.innerHTML = data.notifications.map(n => `
      <div class="notif-item ${n.isRead ? '' : 'unread'}">
        <div class="notif-icon" style="background:${n.type === 'visitor' ? '#eff6ff' : n.type === 'complaint' ? '#fef2f2' : '#ecfdf5'}">
          ${n.type === 'visitor' ? '👤' : n.type === 'complaint' ? '📋' : '💰'}
        </div>
        <div>
          <div class="notif-title">${n.title}</div>
          <div class="notif-msg">${n.message}</div>
          <div class="notif-time">${timeAgo(n.createdAt)}</div>
        </div>
      </div>
    `).join('');
    if (data.unreadCount > 0) {
      await api.markNotificationsRead();
      if (badge) badge.style.display = 'none';
    }
  } catch (err) { /* silent */ }
}

// ─── SET SIDEBAR USER INFO ───
function initSidebarUser() {
  const user = getUser();
  if (!user) return;
  const nameEl = document.getElementById('sidebarUserName');
  const roleEl = document.getElementById('sidebarUserRole');
  const avatarEl = document.getElementById('sidebarAvatar');
  if (nameEl) nameEl.textContent = user.name;
  if (roleEl) roleEl.textContent = user.role;
  if (avatarEl) avatarEl.textContent = user.name?.charAt(0).toUpperCase();
}

// ─── LOGOUT ───
function logout() {
  if (confirm('Are you sure you want to log out?')) api.logout();
}

// ─── SOCKET ───
let socket = null;
function initSocket(userId, handlers = {}) {
  socket = io({ transports: ['websocket', 'polling'] });
  socket.emit('join', userId);
  Object.entries(handlers).forEach(([event, handler]) => socket.on(event, handler));
}

// ─── ACTIVE NAV ───
function setActiveNav() {
  const path = window.location.pathname;
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.getAttribute('href') === path || item.dataset.page === path.split('/').pop());
  });
}

// Init on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  initSidebarToggle();
  initNotifPanel();
  initSidebarUser();
  setActiveNav();
});
