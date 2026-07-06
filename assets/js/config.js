/**
 * RK Health - System Configuration & Data Sync Engine
 */

window.RKHealth = (function () {
  const API_URL_KEY = 'rk_health_api_url';
  const PROFILE_KEY = 'rk_health_profile';

  // Storage Keys
  const APPOINTMENTS_KEY = 'rk_health_appointments';
  const MEDICATIONS_KEY = 'rk_health_medications';
  const SYSTEM_INITIALIZED = 'rk_health_sys_init';
  const THEME_KEY = 'rk_health_theme';

  // Theme support
  function getTheme() {
    return localStorage.getItem(THEME_KEY) || 'light';
  }

  function setTheme(theme) {
    localStorage.setItem(THEME_KEY, theme);
    document.body.classList.toggle('dark-theme', theme === 'dark');
  }

  // Safe immediate theme apply
  if (document.body) {
    document.body.classList.toggle('dark-theme', getTheme() === 'dark');
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      document.body.classList.toggle('dark-theme', getTheme() === 'dark');
    });
  }

  // Seed Mock Data
  const defaultAppointments = [
    { id: "APT-001", patient: "Eleanor Vance", phone: "+1 (555) 123-4567", date: "2026-07-03", time: "10:30", doctor: "Dr. Amanda Ross", department: "Cardiology", status: "Completed", notes: "Routine post-op ECG checkup. Patient feels fine." },
    { id: "APT-002", patient: "Marcus Aurelius", phone: "+1 (555) 987-6543", date: "2026-07-03", time: "14:15", doctor: "Dr. Sarah Jenkins", department: "Neurology", status: "Scheduled", notes: "Migraine follow-up and review of MRI results." },
    { id: "APT-003", patient: "Clarissa Harlowe", phone: "+1 (555) 456-7890", date: "2026-07-04", time: "09:00", doctor: "Dr. James Carter", department: "Pediatrics", status: "Scheduled", notes: "Annual physical checkup and vaccination." },
    { id: "APT-004", patient: "John Watson", phone: "+1 (555) 111-2222", date: "2026-07-04", time: "11:30", doctor: "Dr. Amanda Ross", department: "Cardiology", status: "Scheduled", notes: "Hypertension check and prescription review." },
    { id: "APT-005", patient: "Dorian Gray", phone: "+1 (555) 333-4444", date: "2026-07-02", time: "16:00", doctor: "Dr. Helen Vance", department: "Dermatology", status: "Completed", notes: "Skin rash observation. Recommended hydrocortisone." },
    { id: "APT-006", patient: "Winston Smith", phone: "+1 (555) 888-9999", date: "2026-07-01", time: "13:00", doctor: "Dr. Robert Chen", department: "General Medicine", status: "Cancelled", notes: "Rescheduled by patient due to work emergency." }
  ];

  const defaultMedications = [
    { id: "MED-001", patient: "Eleanor Vance", drug: "Atorvastatin", dosage: "20mg", frequency: "Once daily at bedtime", startDate: "2026-06-01", endDate: "2026-12-01", status: "Active" },
    { id: "MED-002", patient: "Marcus Aurelius", drug: "Sumatriptan", dosage: "50mg", frequency: "As needed for migraine onset", startDate: "2026-05-15", endDate: "2026-08-15", status: "Active" },
    { id: "MED-003", patient: "Clarissa Harlowe", drug: "Amoxicillin", dosage: "250mg", frequency: "Three times daily for 7 days", startDate: "2026-07-01", endDate: "2026-07-08", status: "Active" },
    { id: "MED-004", patient: "John Watson", drug: "Lisinopril", dosage: "10mg", frequency: "Once daily in the morning", startDate: "2026-01-10", endDate: "2026-10-10", status: "Active" },
    { id: "MED-005", patient: "Dorian Gray", drug: "Hydrocortisone Cream 1%", dosage: "Apply thinly", frequency: "Twice daily for 5 days", startDate: "2026-06-25", endDate: "2026-06-30", status: "Completed" },
    { id: "MED-006", patient: "Arthur Dent", drug: "Diazepam", dosage: "5mg", frequency: "Before sleep as needed", startDate: "2026-04-01", endDate: "2026-05-01", status: "Paused" }
  ];

  const defaultProfile = {
    name: "Dr. Shanmuka Rao",
    title: "Chief Medical Officer",
    license: "MC-987452-A",
    email: "shanmuka.rao@rkhealth.org"
  };

  // Initialize System Storage
  function initStorage() {
    if (!localStorage.getItem(SYSTEM_INITIALIZED)) {
      localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(defaultAppointments));
      localStorage.setItem(MEDICATIONS_KEY, JSON.stringify(defaultMedications));
      localStorage.setItem(PROFILE_KEY, JSON.stringify(defaultProfile));
      localStorage.setItem(SYSTEM_INITIALIZED, 'true');
    }
  }

  initStorage();

  // Helper APIs
  function getApiUrl() {
    return localStorage.getItem(API_URL_KEY) || '';
  }

  function setApiUrl(url) {
    if (url) {
      localStorage.setItem(API_URL_KEY, url.trim());
    } else {
      localStorage.removeItem(API_URL_KEY);
    }
  }

  function getProfile() {
    const profile = localStorage.getItem(PROFILE_KEY);
    return profile ? JSON.parse(profile) : defaultProfile;
  }

  function setProfile(profileObj) {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profileObj));
  }

  function loadScript(src) {
    return new Promise((resolve) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        if (window.RKHealthAPI) {
          resolve();
        } else {
          existing.addEventListener('load', resolve);
          existing.addEventListener('error', resolve);
        }
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => resolve();
      script.onerror = () => resolve();
      document.head.appendChild(script);
    });
  }

  // Network check logic (delegated to unified API module)
  async function checkCloudConnection() {
    if (!window.RKHealthAPI) {
      await loadScript('assets/js/api.js');
    }
    if (window.RKHealthAPI && window.RKHealthAPI.checkConnection) {
      return await window.RKHealthAPI.checkConnection();
    }
    return { isConnected: false, mode: 'Offline' };
  }
  // Sidebar dynamic injector (renders same HTML elements on each page dynamically)
  function initCommonLayout(activePage) {
    const sidebarContainer = document.getElementById('sidebar-container');
    if (sidebarContainer) {
      const profile = getProfile();
      sidebarContainer.innerHTML = `
        <div class="app-sidebar" id="appSidebar">
          <div class="sidebar-header">
            <div class="sidebar-logo"><i class="fa-solid fa-heart-pulse"></i></div>
            <h1 class="sidebar-title">RK Health</h1>
          </div>
          <ul class="sidebar-menu">
            <li class="sidebar-item">
              <a href="dashboard.html" class="sidebar-link ${activePage === 'dashboard' ? 'active' : ''}">
                <i class="fa-solid fa-chart-pie"></i> Dashboard
              </a>
            </li>
            <li class="sidebar-item">
              <a href="appointments.html" class="sidebar-link ${activePage === 'appointments' ? 'active' : ''}">
                <i class="fa-solid fa-calendar-check"></i> Appointments
              </a>
            </li>
            <li class="sidebar-item">
              <a href="medications.html" class="sidebar-link ${activePage === 'medications' ? 'active' : ''}">
                <i class="fa-solid fa-pills"></i> Medications
              </a>
            </li>
            <li class="sidebar-item">
              <a href="ai-summary.html" class="sidebar-link ${activePage === 'ai-summary' ? 'active' : ''}">
                <i class="fa-solid fa-brain"></i> AI Summary
              </a>
            </li>
            <li class="sidebar-item">
              <a href="reports.html" class="sidebar-link ${activePage === 'reports' ? 'active' : ''}">
                <i class="fa-solid fa-file-invoice-dollar"></i> Reports
              </a>
            </li>
            <li class="sidebar-item">
              <a href="settings.html" class="sidebar-link ${activePage === 'settings' ? 'active' : ''}">
                <i class="fa-solid fa-sliders"></i> Settings
              </a>
            </li>
          </ul>
          <div class="sidebar-footer">
            <div class="user-profile-sm">
              <div class="avatar-sm">
                ${profile.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
              </div>
              <div class="user-info-sm">
                <p class="user-name">${profile.name}</p>
                <p class="user-role">${profile.title}</p>
              </div>
            </div>
            <div class="connection-status" id="connection-status-panel">
              <span class="status-dot local" id="connection-status-dot"></span>
              <span id="connection-status-text">Checking API...</span>
            </div>
          </div>
        </div>
        <div class="sidebar-overlay" id="sidebarOverlay"></div>
      `;
    }

    // Bind sidebar collapsible logic for tablet/mobile
    const menuToggle = document.getElementById('menu-toggle');
    if (menuToggle) {
      menuToggle.addEventListener('click', function () {
        const sidebar = document.getElementById('appSidebar');
        const overlay = document.getElementById('sidebarOverlay');
        if (sidebar && overlay) {
          sidebar.classList.toggle('show');
          overlay.classList.toggle('show');
        }
      });
    }

    // Toggle click to close sidebar if overlay is clicked
    document.addEventListener('click', function (e) {
      if (e.target && e.target.id === 'sidebarOverlay') {
        const sidebar = document.getElementById('appSidebar');
        const overlay = document.getElementById('sidebarOverlay');
        if (sidebar && overlay) {
          sidebar.classList.remove('show');
          overlay.classList.remove('show');
        }
      }
    });

    // Update connection status dot
    updateStatusIndicator();
  }

  async function updateStatusIndicator() {
    const dot = document.getElementById('connection-status-dot');
    const text = document.getElementById('connection-status-text');
    if (!dot || !text) return;

    const connection = await checkCloudConnection();
    if (connection.isConnected) {
      dot.className = 'status-dot connected';
      text.innerText = 'Sheets Connected';
      dot.setAttribute('title', 'Synced to Google Sheets Database');
    } else {
      dot.className = 'status-dot local';
      text.innerText = getApiUrl() ? 'Cloud Offline' : 'Local Sandbox';
      dot.setAttribute('title', getApiUrl() ? 'Cloud connection failed. Operating in Local sandbox.' : 'No API URL set. Operating locally.');
    }
  }

  // Alerts utility (Dynamic toasts in bottom right)
  function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container-div');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container-div';
      container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
      document.body.appendChild(container);
    }

    const toastId = 'toast-' + Date.now();
    const iconClass = type === 'success' ? 'fa-circle-check text-success' :
      type === 'error' ? 'fa-circle-xmark text-danger' :
        type === 'warning' ? 'fa-triangle-exclamation text-warning' : 'fa-circle-info text-primary';

    const toastHTML = `
      <div id="${toastId}" class="toast align-items-center border-0 glass-card" role="alert" aria-live="assertive" aria-atomic="true">
        <div class="d-flex">
          <div class="toast-body d-flex align-items-center gap-2">
            <i class="fa-solid ${iconClass}"></i>
            <div>${message}</div>
          </div>
          <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
      </div>
    `;
    container.insertAdjacentHTML('beforeend', toastHTML);

    const toastElement = document.getElementById(toastId);
    const bsToast = new bootstrap.Toast(toastElement, { delay: 4000 });
    bsToast.show();

    // clean up after hide
    toastElement.addEventListener('hidden.bs.toast', () => {
      toastElement.remove();
    });
  }

  return {
    getApiUrl,
    setApiUrl,
    getProfile,
    setProfile,
    getTheme,
    setTheme,


    showToast,
    initLayout: initCommonLayout,
    checkConnection: checkCloudConnection,
    updateStatus: updateStatusIndicator
  };
})();
