/* ============================================
   Shared Dashboard Components
   ============================================ */

function buildSidebar(role, activePage) {
  const navItems = {
    resident: [
      { icon: '📊', label: 'Dashboard', href: '/pages/resident-dashboard.html', id: 'resident-dashboard' },
      { icon: '👤', label: 'Visitors', href: '/pages/resident-visitors.html', id: 'resident-visitors' },
      { icon: '📋', label: 'Complaints', href: '/pages/resident-complaints.html', id: 'resident-complaints' },
      { icon: '💰', label: 'Maintenance', href: '/pages/resident-maintenance.html', id: 'resident-maintenance' },
      { icon: '👤', label: 'Profile', href: '/pages/profile.html', id: 'profile' },
    ],
    security: [
      { icon: '📊', label: 'Dashboard', href: '/pages/security-dashboard.html', id: 'security-dashboard' },
      { icon: '➕', label: 'Add Visitor', href: '/pages/security-add-visitor.html', id: 'security-add-visitor' },
      { icon: '📜', label: 'Visitor History', href: '/pages/security-visitors.html', id: 'security-visitors' },
      { icon: '👤', label: 'Profile', href: '/pages/profile.html', id: 'profile' },
    ],
    admin: [
      { icon: '📊', label: 'Dashboard', href: '/pages/admin-dashboard.html', id: 'admin-dashboard' },
      { icon: '👥', label: 'Residents', href: '/pages/admin-residents.html', id: 'admin-residents' },
      { icon: '🚗', label: 'Visitors', href: '/pages/admin-visitors.html', id: 'admin-visitors' },
      { icon: '📋', label: 'Complaints', href: '/pages/admin-complaints.html', id: 'admin-complaints' },
      { icon: '💰', label: 'Maintenance', href: '/pages/admin-maintenance.html', id: 'admin-maintenance' },
      { icon: '📈', label: 'Analytics', href: '/pages/admin-analytics.html', id: 'admin-analytics' },
    ]
  };

  const items = navItems[role] || [];
  const user = getUser();

  return `
    <div class="sidebar-brand">
      <div class="sidebar-logo">
        <div class="logo-icon">🏘️</div>
        <div>
          <div class="logo-text">CommunityHub</div>
          <div class="logo-sub">Smart Community OS</div>
        </div>
      </div>
    </div>
    <div class="sidebar-user">
      <div class="user-avatar" id="sidebarAvatar">${user?.name?.charAt(0).toUpperCase() || '?'}</div>
      <div class="user-info">
        <div class="user-name" id="sidebarUserName">${user?.name || 'User'}</div>
        <div class="user-role" id="sidebarUserRole">${user?.role || role}</div>
      </div>
    </div>
    <nav class="sidebar-nav">
      <div class="nav-section-label">Navigation</div>
      ${items.map(item => `
        <a href="${item.href}" class="nav-item ${item.id === activePage ? 'active' : ''}" data-page="${item.id}">
          <span class="nav-icon">${item.icon}</span>
          ${item.label}
          ${item.id === 'resident-visitors' ? '<span class="nav-badge" id="pendingVisitorBadge" style="display:none">!</span>' : ''}
        </a>
      `).join('')}
    </nav>
    <div class="sidebar-footer">
      <button onclick="logout()" class="nav-item" style="width:100%;border:none;background:transparent;cursor:pointer;color:#ef4444">
        <span class="nav-icon">🚪</span> Logout
      </button>
    </div>
  `;
}

function buildTopbar(title, subtitle = '') {
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button id="sidebarToggle" class="btn btn-ghost btn-icon" style="margin-right:8px;display:none" onclick="document.querySelector('.sidebar').classList.toggle('open')">☰</button>
        <div>
          <div class="page-title">${title}</div>
          ${subtitle ? `<div class="page-subtitle">${subtitle}</div>` : ''}
        </div>
      </div>
      <div class="topbar-right">
        <button class="topbar-btn" id="notifBtn" title="Notifications">
          🔔
          <span class="notif-dot" id="notifBadge" style="display:none"></span>
        </button>
        <div class="user-avatar" style="width:36px;height:36px;font-size:.85rem;cursor:pointer" id="topbarAvatar"></div>
      </div>
    </div>
    <div class="notif-panel" id="notifPanel">
      <div class="notif-header">
        <span style="font-size:.9rem;font-weight:700">Notifications</span>
        <button onclick="api.markNotificationsRead().then(loadNotifications)" class="btn btn-ghost btn-sm">Mark all read</button>
      </div>
      <div id="notifList"></div>
    </div>
  `;
}

function initPage(role, activePage, topbarTitle, topbarSubtitle = '') {
  const user = requireAuth(role);
  if (!user) return null;
  document.querySelector('.sidebar').innerHTML = buildSidebar(role, activePage);
  document.getElementById('topbarContainer').innerHTML = buildTopbar(topbarTitle, topbarSubtitle);
  // Set topbar avatar
  const av = document.getElementById('topbarAvatar');
  if (av) { av.textContent = user.name?.charAt(0).toUpperCase(); av.style.background = 'linear-gradient(135deg,var(--primary),var(--accent))'; av.style.color='#fff'; av.style.display='flex'; av.style.alignItems='center'; av.style.justifyContent='center'; av.style.borderRadius='50%'; av.style.fontWeight='700'; }
  // Mobile toggle visibility
  if (window.innerWidth <= 768) {
    const toggle = document.getElementById('sidebarToggle');
    if (toggle) toggle.style.display = 'flex';
  }
  // Init notification
  initNotifPanel();
  loadNotifications();
  return user;
}
