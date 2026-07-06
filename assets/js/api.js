/**
 * RK Health - Reusable API Communications Module
 */

window.RKHealthAPI = (function() {
  // Storage Keys for Local Sandboxing Fallback
  const APPOINTMENTS_KEY = 'rk_health_appointments';
  const MEDICATIONS_KEY = 'rk_health_medications';

  // Helper: Retrieve and sanitize Apps Script URL
  function getCleanApiUrl() {
    const rawUrl = (window.RKHealth && window.RKHealth.getApiUrl) ? window.RKHealth.getApiUrl() : (localStorage.getItem('rk_health_api_url') || '');
    if (!rawUrl) return '';
    return rawUrl.trim().replace(/\/+$/, '');
  }

  // Helper: Capitalize String
  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  // Connection diagnostics checker
  async function checkConnection() {
    const apiUrl = getCleanApiUrl();
    console.log(`[API Request] OUTGOING checkConnection to: ${apiUrl || 'Local Sandbox'}`);
    if (!apiUrl) {
      console.log(`[API Response] checkConnection result: Local Sandbox mode.`);
      return { isConnected: false, mode: 'Local Storage' };
    }
    try {
      const response = await fetch(`${apiUrl}?action=ping&_t=${Date.now()}`, {
        method: 'GET',
        mode: 'cors',
        cache: 'no-cache'
      });
      console.log(`[API Response] Status: ${response.status} ${response.statusText}`);
      if (!response.ok) {
        throw new Error(`HTTP Error Status: ${response.status}`);
      }
      const resJson = await response.json();
      console.log(`[API Response] JSON:`, resJson);
      if (resJson && resJson.success === true) {
        return { isConnected: true, mode: 'Google Sheets API' };
      } else {
        throw new Error(resJson ? resJson.message : 'Invalid response format');
      }
    } catch (err) {
      console.error("[API Error] Connection verification failed:", err);
    }
    return { isConnected: false, mode: 'Offline' };
  }

  // Reusable core fetch engine (GET)
  async function fetchEntities(entity) {
    const apiUrl = getCleanApiUrl();
    console.log(`[API Request] OUTGOING fetchEntities for "${entity}" from: ${apiUrl || 'Local Storage'}`);
    if (apiUrl) {
      try {
        const response = await fetch(`${apiUrl}?action=get${capitalize(entity)}&_t=${Date.now()}`, {
          method: 'GET',
          mode: 'cors',
          cache: 'no-cache'
        });
        console.log(`[API Response] Status: ${response.status} ${response.statusText}`);
        if (!response.ok) {
          throw new Error(`HTTP Error Status: ${response.status}`);
        }
        const resJson = await response.json();
        console.log(`[API Response] JSON:`, resJson);
        if (resJson && resJson.success === true && Array.isArray(resJson.data)) {
          // Update local storage cache copy
          localStorage.setItem(`rk_health_${entity}`, JSON.stringify(resJson.data));
          return resJson.data;
        } else {
          throw new Error(resJson ? resJson.message : 'Invalid database response');
        }
      } catch (err) {
        console.error(`[API Error] Failed to fetch ${entity} from Google Sheets API:`, err);
        // Fallback to local storage copy when API is offline/unavailable
      }
    }
    // Local Fallback
    console.log(`[API Local] Reading "${entity}" from LocalStorage.`);
    const local = localStorage.getItem(`rk_health_${entity}`);
    return local ? JSON.parse(local) : [];
  }

  // Reusable core save engine (GET query routing to bypass CORS redirects)
  async function saveEntity(entity, action, data) {
    const apiUrl = getCleanApiUrl();
    
    // Validation failure check
    if (!entity || !action || !data) {
      console.error(`[API Validation Failure] Missing arguments: entity="${entity}", action="${action}", data=`, data);
      return {
        success: false,
        synced: false,
        message: "Validation Failure: Missing required transaction data."
      };
    }

    console.log(`[API Request] OUTGOING saveEntity for "${entity}" [${action}]:`, data);

    if (apiUrl) {
      try {
        const response = await fetch(`${apiUrl}?action=${action}&data=${encodeURIComponent(JSON.stringify(data))}&_t=${Date.now()}`, {
          method: 'GET',
          mode: 'cors',
          cache: 'no-cache'
        });
        
        console.log(`[API Response] Status: ${response.status} ${response.statusText}`);
        if (!response.ok) {
          throw new Error(`HTTP Error Status: ${response.status}`);
        }
        
        const resJson = await response.json();
        console.log(`[API Response] JSON:`, resJson);

        if (resJson && resJson.success === true) {
          let responseData = resJson.data || data;
          
          // Update local cache since cloud update succeeded
          const key = `rk_health_${entity}`;
          let items = JSON.parse(localStorage.getItem(key)) || [];

          if (action.startsWith('add')) {
            items = items.filter(item => item.id !== responseData.id);
            items.unshift(responseData);
          } else if (action.startsWith('update')) {
            items = items.map(item => item.id === responseData.id ? responseData : item);
          } else if (action.startsWith('delete')) {
            const id = typeof responseData === 'object' ? responseData.id : responseData;
            items = items.filter(item => item.id !== id);
          }

          localStorage.setItem(key, JSON.stringify(items));
          
          return {
            success: true,
            synced: true,
            message: resJson.message || "Synced successfully",
            data: responseData
          };
        } else {
          const errMsg = resJson ? resJson.message : "Invalid JSON response";
          throw new Error(errMsg || "Google Sheets server rejected the operation.");
        }
      } catch (err) {
        console.error(`[API Error] Failed to execute ${action} on Google Sheets:`, err);
        return {
          success: false,
          synced: false,
          message: err.message || "Connection to Google Sheets failed."
        };
      }
    }

    // Local Sandbox Mode
    console.log(`[API Local] Executing ${action} locally in LocalStorage sandbox.`);
    const key = `rk_health_${entity}`;
    let items = JSON.parse(localStorage.getItem(key)) || [];

    if (action.startsWith('add')) {
      items = items.filter(item => item.id !== data.id);
      items.unshift(data);
    } else if (action.startsWith('update')) {
      items = items.map(item => item.id === data.id ? data : item);
    } else if (action.startsWith('delete')) {
      const id = typeof data === 'object' ? data.id : data;
      items = items.filter(item => item.id !== id);
    }

    localStorage.setItem(key, JSON.stringify(items));
    
    return { 
      success: true, 
      synced: false, 
      message: "Operated in Local Sandbox", 
      data: data 
    };
  }

  // Expose Reusable API communication methods
  return {
    checkConnection: checkConnection,

    fetchAppointments: () => fetchEntities('appointments'),
    addAppointment: (data) => saveEntity('appointments', 'addAppointment', data),
    updateAppointment: (data) => saveEntity('appointments', 'updateAppointment', data),
    deleteAppointment: (id) => saveEntity('appointments', 'deleteAppointment', { id: id }),

    fetchMedications: () => fetchEntities('medications'),
    addMedication: (data) => saveEntity('medications', 'addMedication', data),
    updateMedication: (data) => saveEntity('medications', 'updateMedication', data),
    deleteMedication: (id) => saveEntity('medications', 'deleteMedication', { id: id }),

    // Support legacy names just in case
    getAppointments: () => fetchEntities('appointments'),
    getMedications: () => fetchEntities('medications'),
    saveAppointment: (action, data) => saveEntity('appointments', action, data),
    saveMedication: (action, data) => saveEntity('medications', action, data)
  };
})();
