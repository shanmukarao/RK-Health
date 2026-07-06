/**
 * RK Health - Medication Tracking Controller
 */

document.addEventListener('DOMContentLoaded', async function() {
  // Initialize common sidebar layout
  RKHealth.initLayout('medications');

  // Cache Bootstrap Modals
  const medicationModalEl = document.getElementById('medicationModal');
  const medicationModal = new bootstrap.Modal(medicationModalEl);
  const deleteModalEl = document.getElementById('deleteConfirmModal');
  const deleteModal = new bootstrap.Modal(deleteModalEl);

  // Form Elements
  const medForm = document.getElementById('medication-form');
  const modalTitle = document.getElementById('medicationModalLabel');
  const medSubmitBtn = document.getElementById('btn-save-submit');

  // Form Fields
  const inputId = document.getElementById('medication-id');
  const inputPatient = document.getElementById('form-patient');
  const inputDrug = document.getElementById('form-drug');
  const inputDosage = document.getElementById('form-dosage');
  const inputFrequency = document.getElementById('form-frequency');
  const inputStart = document.getElementById('form-start-date');
  const inputEnd = document.getElementById('form-end-date');
  const inputStatus = document.getElementById('form-status');

  // Filters
  const searchInput = document.getElementById('search-input');
  const filterStatus = document.getElementById('filter-status');

  // Data Store
  let medicationsList = [];
  let deleteTargetId = null;

  // Initialize and Fetch Medications
  async function loadData() {
    medicationsList = await RKHealthAPI.fetchMedications();
    renderMedications();
  }

  await loadData();

  // Bind Search and Filter Events
  searchInput.addEventListener('input', renderMedications);
  filterStatus.addEventListener('change', renderMedications);

  // Trigger Add Medication Modal
  document.getElementById('btn-add-medication').addEventListener('click', function() {
    medForm.classList.remove('was-validated');
    medForm.reset();
    inputId.value = '';
    
    // Default dates
    const today = new Date().toISOString().split('T')[0];
    inputStart.value = today;
    
    // Default end date is 30 days from now
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 30);
    inputEnd.value = futureDate.toISOString().split('T')[0];

    inputStatus.value = 'Active';
    modalTitle.textContent = 'Add Medication Record';
    medSubmitBtn.textContent = 'Save Medication';
    medicationModal.show();
  });

  // Handle Form Submission
  medForm.addEventListener('submit', async function(e) {
    e.preventDefault();

    if (!medForm.checkValidity()) {
      e.stopPropagation();
      medForm.classList.add('was-validated');
      return;
    }

    medSubmitBtn.disabled = true;
    medSubmitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Saving...';

    const isEdit = inputId.value !== '';
    const medData = {
      id: isEdit ? inputId.value : 'MED-' + Date.now(),
      patient: inputPatient.value.trim(),
      drug: inputDrug.value.trim(),
      dosage: inputDosage.value.trim(),
      frequency: inputFrequency.value.trim(),
      startDate: inputStart.value,
      endDate: inputEnd.value,
      status: inputStatus.value
    };

    let response;
    if (isEdit) {
      response = await RKHealthAPI.updateMedication(medData);
    } else {
      response = await RKHealthAPI.addMedication(medData);
    }

    medSubmitBtn.disabled = false;
    medSubmitBtn.textContent = 'Save Medication';

    if (response.success) {
      medicationModal.hide();
      const modeText = response.synced ? 'Synced to Cloud' : 'Cached Locally';
      RKHealth.showToast(`Medication successfully ${isEdit ? 'updated' : 'recorded'}! (${modeText})`, 'success');
      await loadData();
    } else {
      medSubmitBtn.textContent = isEdit ? 'Update Record' : 'Save Medication';
      RKHealth.showToast(`Failed to record medication: ${response.message}`, 'error');
    }
  });

  // Dynamic Event Delegations (Edit / Delete buttons in card grid)
  document.getElementById('medications-grid').addEventListener('click', function(e) {
    const editBtn = e.target.closest('.btn-edit-med');
    const deleteBtn = e.target.closest('.btn-delete-med');

    if (editBtn) {
      const medId = editBtn.getAttribute('data-id');
      const med = medicationsList.find(m => m.id === medId);
      if (med) {
        inputId.value = med.id;
        inputPatient.value = med.patient;
        inputDrug.value = med.drug;
        inputDosage.value = med.dosage;
        inputFrequency.value = med.frequency;
        inputStart.value = med.startDate;
        inputEnd.value = med.endDate;
        inputStatus.value = med.status;

        medForm.classList.remove('was-validated');
        modalTitle.textContent = 'Edit Medication Details';
        medSubmitBtn.textContent = 'Update Record';
        medicationModal.show();
      }
    }

    if (deleteBtn) {
      deleteTargetId = deleteBtn.getAttribute('data-id');
      deleteModal.show();
    }
  });

  // Confirm delete medication
  document.getElementById('btn-confirm-delete-action').addEventListener('click', async function() {
    if (!deleteTargetId) return;

    const confirmBtn = this;
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Deleting...';

    const response = await RKHealthAPI.deleteMedication(deleteTargetId);

    confirmBtn.disabled = false;
    confirmBtn.textContent = 'Delete Record';
    deleteModal.hide();

    if (response.success) {
      const modeText = response.synced ? 'Synced to Cloud' : 'Cached Locally';
      RKHealth.showToast(`Medication record deleted! (${modeText})`, 'warning');
      await loadData();
    } else {
      RKHealth.showToast(`Failed to delete medication record: ${response.message}`, 'error');
    }
  });

  /**
   * Filter and grid rendering engine
   */
  function renderMedications() {
    const grid = document.getElementById('medications-grid');
    if (!grid) return;

    const query = searchInput.value.toLowerCase().trim();
    const statusVal = filterStatus.value.toLowerCase();

    // Filter array
    const filtered = medicationsList.filter(med => {
      const searchMatch = !query || 
        med.patient.toLowerCase().includes(query) ||
        med.drug.toLowerCase().includes(query) ||
        med.id.toLowerCase().includes(query);

      const statusMatch = statusVal === 'all' || med.status.toLowerCase() === statusVal;

      return searchMatch && statusMatch;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="col-12 text-center text-secondary py-5">
          <i class="fa-solid fa-pills fs-1 mb-3 text-secondary opacity-50 d-block"></i>
          No medication records match current filters.
        </div>
      `;
      return;
    }

    grid.innerHTML = '';
    filtered.forEach(med => {
      // Calculate progress percentage
      const start = new Date(med.startDate);
      const end = new Date(med.endDate);
      const today = new Date();
      
      let progress = 0;
      let remainingDays = 0;
      let totalDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
      
      if (today < start) {
        progress = 0;
        remainingDays = totalDays;
      } else if (today > end) {
        progress = 100;
        remainingDays = 0;
      } else {
        progress = Math.round(((today - start) / (end - start)) * 100);
        remainingDays = Math.round((end - today) / (1000 * 60 * 60 * 24));
      }

      // Check status completion logic
      let statusClass = 'status-badge-active';
      if (med.status.toLowerCase() === 'completed') {
        statusClass = 'status-badge-completed';
        progress = 100;
        remainingDays = 0;
      }
      if (med.status.toLowerCase() === 'paused') {
        statusClass = 'status-badge-paused';
      }

      // Generate card template
      const cardHTML = `
        <div class="col">
          <div class="card glass-card border-0 med-card h-100">
            <div class="med-header">
              <div>
                <h3 class="med-title"><i class="fa-solid fa-prescription-bottle-medical text-primary me-2"></i>${med.drug}</h3>
                <p class="med-patient">Patient: <strong>${med.patient}</strong></p>
              </div>
              <span class="status-badge ${statusClass}">${med.status}</span>
            </div>

            <div class="med-dosage">${med.dosage} &bull; ${med.frequency}</div>

            <ul class="med-details mb-3">
              <li class="med-details-item">
                <span>Start Date</span>
                <strong>${formatDate(med.startDate)}</strong>
              </li>
              <li class="med-details-item">
                <span>End Date</span>
                <strong>${formatDate(med.endDate)}</strong>
              </li>
              <li class="med-details-item">
                <span>Course Schedule</span>
                <strong>${totalDays} Days</strong>
              </li>
            </ul>

            <div class="mt-auto">
              <div class="med-progress-label">
                <span>Course Progress</span>
                <strong>${progress}% Completed</strong>
              </div>
              <div class="progress mb-3">
                <div class="progress-bar" role="progressbar" style="width: ${progress}%" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"></div>
              </div>
              
              <div class="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
                <span class="text-secondary small">
                  <i class="fa-solid fa-clock-rotate-left me-1"></i>
                  ${remainingDays > 0 ? `${remainingDays} days remaining` : 'Course completed'}
                </span>
                <div class="d-flex gap-1">
                  <button class="btn btn-outline-primary btn-sm rounded-pill btn-edit-med" data-id="${med.id}" title="Edit Record">
                    <i class="fa-solid fa-pen"></i>
                  </button>
                  <button class="btn btn-outline-danger btn-sm rounded-pill btn-delete-med" data-id="${med.id}" title="Delete Record">
                    <i class="fa-solid fa-trash"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
      grid.insertAdjacentHTML('beforeend', cardHTML);
    });
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    const dateObj = new Date(dateStr);
    if (isNaN(dateObj.getTime())) return dateStr;
    return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
});
