/**
 * RK Health - Settings Configuration Script
 */

document.addEventListener('DOMContentLoaded', async function() {
  // Initialize common sidebar layout
  RKHealth.initLayout('settings');

  // Cache elements
  const profileForm = document.getElementById('profile-form');
  const profName = document.getElementById('profile-name');
  const profTitle = document.getElementById('profile-title');
  const profLicense = document.getElementById('profile-license');
  const profEmail = document.getElementById('profile-email');
  const selectTheme = document.getElementById('settings-theme');

  const apiUrlInput = document.getElementById('api-url-input');
  const btnTestApi = document.getElementById('btn-test-api');
  const btnSaveApi = document.getElementById('btn-save-api');
  
  const apiBadge = document.getElementById('api-status-badge');
  const apiDesc = document.getElementById('api-status-desc');
  const btnReset = document.getElementById('btn-reset-sandbox');

  // Load Initial Settings
  const profile = RKHealth.getProfile();
  profName.value = profile.name || '';
  profTitle.value = profile.title || '';
  profLicense.value = profile.license || '';
  profEmail.value = profile.email || '';
  selectTheme.value = RKHealth.getTheme();

  apiUrlInput.value = RKHealth.getApiUrl();

  // Initial Connection Diagnostics
  await runConnectionDiagnostics();

  // Save profile event
  profileForm.addEventListener('submit', function(e) {
    e.preventDefault();

    const updatedProfile = {
      name: profName.value.trim(),
      title: profTitle.value.trim(),
      license: profLicense.value.trim(),
      email: profEmail.value.trim()
    };

    RKHealth.setProfile(updatedProfile);
    RKHealth.setTheme(selectTheme.value);
    
    RKHealth.initLayout('settings'); // re-init to refresh name/role in sidebar footer
    RKHealth.showToast('Profile and settings updated successfully!', 'success');
  });

  // Test API Connection event
  btnTestApi.addEventListener('click', async function() {
    const originalText = this.innerHTML;
    this.disabled = true;
    this.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Testing...';
    
    // Temporarily apply input URL to check without saving
    const tempUrl = apiUrlInput.value.trim();
    const currentSaved = RKHealth.getApiUrl();
    
    if (tempUrl) {
      localStorage.setItem('rk_health_api_url', tempUrl);
    } else {
      localStorage.removeItem('rk_health_api_url');
    }

    const testRes = await RKHealth.checkConnection();

    // Revert URL in storage if different
    if (currentSaved) {
      localStorage.setItem('rk_health_api_url', currentSaved);
    } else {
      localStorage.removeItem('rk_health_api_url');
    }

    this.disabled = false;
    this.innerHTML = originalText;

    if (testRes.isConnected) {
      updateApiDisplay(true, 'Google Sheets API Connected successfully! Persistence active.');
      RKHealth.showToast('Connection verified successfully!', 'success');
    } else {
      const failReason = tempUrl ? 'Web App URL returned invalid or offline. Verify CORS setup.' : 'Sandbox Mode enabled. No backend specified.';
      updateApiDisplay(false, failReason);
      if (tempUrl) {
        RKHealth.showToast('Failed to connect to Apps Script URL. Check configuration.', 'error');
      } else {
        RKHealth.showToast('Operating in local sandbox mode.', 'info');
      }
    }
  });

  // Save API URL event
  btnSaveApi.addEventListener('click', async function() {
    const url = apiUrlInput.value.trim();
    
    btnSaveApi.disabled = true;
    btnSaveApi.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Saving...';

    RKHealth.setApiUrl(url);
    await runConnectionDiagnostics();
    RKHealth.initLayout('settings'); // update connection status badge in sidebar footer
    
    btnSaveApi.disabled = false;
    btnSaveApi.innerHTML = '<i class="fa-solid fa-cloud me-1"></i> Sync & Save';

    RKHealth.showToast('API URL Configuration saved.', 'success');
  });

  // Reset Sandbox event
  btnReset.addEventListener('click', function() {
    if (confirm('Are you sure you want to restore defaults? All local adjustments will be wiped.')) {
      localStorage.clear();
      RKHealth.showToast('Resetting database. Reloading operational modules...', 'warning');
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    }
  });

  /**
   * Runs diagnostic connection checks and updates UI panels
   */
  async function runConnectionDiagnostics() {
    apiBadge.className = 'badge bg-secondary rounded-pill px-3';
    apiBadge.textContent = 'Scanning...';
    apiDesc.textContent = 'Pinging configured backend API endpoints...';

    const status = await RKHealth.checkConnection();
    
    if (status.isConnected) {
      updateApiDisplay(true, 'Persistent syncing enabled. All appointment and medicine records will write to Google Sheets.');
    } else {
      const desc = RKHealth.getApiUrl() ? 
        'Google Sheets backend configured but returned offline. Active writes will cache in browser local storage.' : 
        'No Sync URL is configured. Operating in a client-side sandbox environment.';
      updateApiDisplay(false, desc);
    }
  }

  function updateApiDisplay(isConnected, description) {
    if (isConnected) {
      apiBadge.className = 'badge bg-success rounded-pill px-3';
      apiBadge.textContent = 'Connected';
      apiDesc.textContent = description;
    } else {
      apiBadge.className = 'badge bg-danger rounded-pill px-3';
      apiBadge.textContent = 'Offline';
      apiDesc.textContent = description;
    }
  }
});
