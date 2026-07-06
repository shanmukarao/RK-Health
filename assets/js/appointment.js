/**
 * RK Health - Appointment Scheduler Controller
 */

document.addEventListener('DOMContentLoaded', async function() {
  // Initialize common sidebar layout
  RKHealth.initLayout('appointments');

  // Cache Bootstrap Modals
  const appointmentModalEl = document.getElementById('appointmentModal');
  const appointmentModal = new bootstrap.Modal(appointmentModalEl);
  const deleteModalEl = document.getElementById('deleteConfirmModal');
  const deleteModal = new bootstrap.Modal(deleteModalEl);

  // Form elements
  const appForm = document.getElementById('appointment-form');
  const modalTitle = document.getElementById('appointmentModalLabel');
  const appSubmitBtn = document.getElementById('btn-save-submit');
  
  // Form input elements
  const inputId = document.getElementById('appointment-id');
  const inputPatient = document.getElementById('form-patient');
  const inputPhone = document.getElementById('form-phone');
  const inputDate = document.getElementById('form-date');
  const inputTime = document.getElementById('form-time');
  const inputDoctor = document.getElementById('form-doctor');
  const inputDept = document.getElementById('form-department');
  const inputStatus = document.getElementById('form-status');
  const inputNotes = document.getElementById('form-notes');

  // Filter elements
  const searchInput = document.getElementById('search-input');
  const filterStatus = document.getElementById('filter-status');
  const filterDept = document.getElementById('filter-department');

  // Data Store
  let appointmentsList = [];
  let deleteTargetId = null;

  // Initialize and Fetch Scheduler
  async function loadData() {
    appointmentsList = await RKHealthAPI.fetchAppointments();
    renderAppointments();
  }

  await loadData();

  // Bind Search and Filter Events
  searchInput.addEventListener('input', renderAppointments);
  filterStatus.addEventListener('change', renderAppointments);
  filterDept.addEventListener('change', renderAppointments);

  // Trigger Add Appointment Modal
  document.getElementById('btn-add-appointment').addEventListener('click', function() {
    appForm.classList.remove('was-validated');
    appForm.reset();
    inputId.value = '';
    
    // Default form options
    inputStatus.value = 'Scheduled';
    inputDate.value = new Date().toISOString().split('T')[0];
    
    modalTitle.textContent = 'Schedule New Appointment';
    appSubmitBtn.textContent = 'Create Appointment';
    appointmentModal.show();
  });

  // Handle Form Submission
  appForm.addEventListener('submit', async function(e) {
    e.preventDefault();

    if (!appForm.checkValidity()) {
      e.stopPropagation();
      appForm.classList.add('was-validated');
      return;
    }

    appSubmitBtn.disabled = true;
    appSubmitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Saving...';

    const isEdit = inputId.value !== '';
    const aptData = {
      id: isEdit ? inputId.value : 'APT-' + Date.now(),
      patient: inputPatient.value.trim(),
      phone: inputPhone.value.trim(),
      date: inputDate.value,
      time: inputTime.value,
      doctor: inputDoctor.value.trim(),
      department: inputDept.value,
      status: inputStatus.value,
      notes: inputNotes.value.trim()
    };

    let response;
    if (isEdit) {
      response = await RKHealthAPI.updateAppointment(aptData);
    } else {
      response = await RKHealthAPI.addAppointment(aptData);
    }

    appSubmitBtn.disabled = false;
    appSubmitBtn.textContent = 'Save Appointment';

    if (response.success) {
      appointmentModal.hide();
      const modeText = response.synced ? 'Synced to Cloud' : 'Cached Locally';
      RKHealth.showToast(`Appointment successfully ${isEdit ? 'updated' : 'scheduled'}! (${modeText})`, 'success');
      await loadData();
    } else {
      appSubmitBtn.textContent = isEdit ? 'Update Appointment' : 'Create Appointment';
      RKHealth.showToast(`Failed to save appointment: ${response.message}`, 'error');
    }
  });

  // Dynamic Event Delegations (Edit / Delete buttons in table rows)
  document.getElementById('appointments-tbody').addEventListener('click', async function(e) {
    const editBtn = e.target.closest('.btn-edit-appointment');
    const deleteBtn = e.target.closest('.btn-delete-appointment');

    if (editBtn) {
      const aptId = editBtn.getAttribute('data-id');
      const apt = appointmentsList.find(a => a.id === aptId);
      if (apt) {
        // Prefill Form
        inputId.value = apt.Id;
        inputPatient.value = apt.Patient;
        inputPhone.value = apt.Phone || '';
        inputDate.value = apt.Date;
        inputTime.value = apt.Time;
        inputDoctor.value = apt.Doctor;
        inputDept.value = apt.Department;
        inputStatus.value = apt.Status;
        inputNotes.value = apt.notes || '';

        appForm.classList.remove('was-validated');
        modalTitle.textContent = 'Edit Appointment Details';
        appSubmitBtn.textContent = 'Update Appointment';
        appointmentModal.show();
      }
    }

    if (deleteBtn) {
      deleteTargetId = deleteBtn.getAttribute('data-id');
      deleteModal.show();
    }
  });

  // Confirm deletion handler
  document.getElementById('btn-confirm-delete-action').addEventListener('click', async function() {
    if (!deleteTargetId) return;

    const confirmBtn = this;
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Cancelling...';

    const response = await RKHealthAPI.deleteAppointment(deleteTargetId);

    confirmBtn.disabled = false;
    confirmBtn.textContent = 'Cancel Slot';
    deleteModal.hide();

    if (response.success) {
      const modeText = response.synced ? 'Synced to Cloud' : 'Cached Locally';
      RKHealth.showToast(`Appointment successfully removed! (${modeText})`, 'warning');
      await loadData();
    } else {
      RKHealth.showToast(`Failed to remove appointment: ${response.message}`, 'error');
    }
  });

  /**
   * Filter logic and layout rendering engine
   */
  function renderAppointments() {
    const tbody = document.getElementById('appointments-tbody');
    if (!tbody) return;

    const query = searchInput.value.toLowerCase().trim();
    const statusVal = filterStatus.value.toLowerCase();
    const deptVal = filterDept.value;

    // Filter array
    const filtered = appointmentsList.filter(apt => {
      // Search matches
      const searchMatch = !query || 
        apt.Patient.toLowerCase().includes(query) ||
        (apt.Phone && apt.Phone.includes(query)) ||
        apt.Doctor.toLowerCase().includes(query) ||
        (apt.notes && apt.notes.toLowerCase().includes(query)) ||
        apt.Id.toLowerCase().includes(query);

      // Status matches
      const statusMatch = statusVal === 'all' || apt.Status.toLowerCase() === statusVal;

      // Department matches
      const deptMatch = deptVal === 'all' || apt.Department === deptVal;

      return searchMatch && statusMatch && deptMatch;
    });

    // Render table rows
    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="text-center text-secondary py-5">
            <i class="fa-solid fa-folder-open fs-2 mb-2 d-block text-secondary opacity-50"></i>
            No matching appointment records found.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = '';
    
    // Sort in chronological order (newest date-time first)
    const sorted = [...filtered].sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.time || '00:00'}`);
      const dateB = new Date(`${b.date}T${b.time || '00:00'}`);
      return dateB - dateA;
    });

    console.log('Rendering appointments:', sorted);
    sorted.forEach(apt => {
      console.log(apt);
      const initials = apt.Patient ? apt.Patient.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'PT';
      
      let statusClass = 'status-badge-scheduled';
      console.log(apt.Status.toLowerCase());
      if (apt.Status.toLowerCase() === 'completed') statusClass = 'status-badge-completed';
      if (apt.Status.toLowerCase() === 'cancelled') statusClass = 'status-badge-cancelled';

      const rowHTML = `
        <tr>
          <td><span class="text-secondary small fw-bold">${apt.Id}</span></td>
          <td>
            <div class="d-flex align-items-center gap-2">
              <div class="appointment-table-img">${initials}</div>
              <div>
                <span class="fw-semibold d-block">${apt.Patient}</span>
                <span class="text-secondary small d-block">${apt.Phone || 'No phone'}</span>
              </div>
            </div>
          </td>
          <td>
            <div class="doctor-badge">
              <div class="doctor-avatar-sm">${apt.Doctor.replace('Dr. ', '')[0]}</div>
              <div>
                <span class="d-block text-dark">${apt.Doctor}</span>
                <span class="text-secondary d-block" style="font-size: 0.75rem;">${apt.Department}</span>
              </div>
            </div>
          </td>
          <td>
            <span class="fw-semibold d-block">${formatDate(apt.Date)}</span>
            <span class="text-secondary small d-block">${apt.Time}</span>
          </td>
          <td>
            <span class="status-badge ${statusClass}">
              <i class="fa-solid ${apt.Status.toLowerCase() === 'completed' ? 'fa-check' : apt.Status.toLowerCase() === 'cancelled' ? 'fa-xmark' : 'fa-clock'} me-1"></i>
              ${apt.Status}
            </span>
          </td>
          <td>
            <div class="text-truncate" style="max-width: 160px;" title="${apt.notes || ''}">
              ${apt.notes || '<span class="text-secondary italic opacity-50">None</span>'}
            </div>
          </td>
          <td class="text-end">
            <div class="d-flex justify-content-end gap-1">
              <button class="btn btn-outline-primary btn-sm rounded-pill btn-edit-appointment" data-id="${apt.Id}" title="Edit Detail">
                <i class="fa-solid fa-pen"></i>
              </button>
              <button class="btn btn-outline-danger btn-sm rounded-pill btn-delete-appointment" data-id="${apt.Id}" title="Cancel Slot">
                <i class="fa-solid fa-calendar-xmark"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
      tbody.insertAdjacentHTML('beforeend', rowHTML);
    });
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    const dateObj = new Date(dateStr);
    if (isNaN(dateObj.getTime())) return dateStr;
    return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
});
