/**
 * RK Health - Report Compilation Controller
 */

document.addEventListener('DOMContentLoaded', async function() {
  // Initialize common sidebar layout
  RKHealth.initLayout('reports');

  // Cache elements
  const inputStart = document.getElementById('report-start-date');
  const inputEnd = document.getElementById('report-end-date');
  const selectDept = document.getElementById('report-dept');
  const selectStatus = document.getElementById('report-status');
  const btnCompile = document.getElementById('btn-generate-report');
  const btnPrint = document.getElementById('btn-print-report');

  const initialPanel = document.getElementById('report-state-initial');
  const previewSheet = document.getElementById('report-preview-sheet');
  const tbody = document.getElementById('report-table-tbody');

  // Set default dates (first day of current month to today)
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
  
  inputStart.value = firstDay.toISOString().split('T')[0];
  inputEnd.value = today.toISOString().split('T')[0];

  // Data Store
  let appointmentsList = [];
  let medicationsList = [];

  async function loadData() {
    appointmentsList = await RKHealthAPI.fetchAppointments();
    medicationsList = await RKHealthAPI.fetchMedications();
  }

  await loadData();

  // Handle Compile Button Click
  btnCompile.addEventListener('click', function() {
    const startVal = inputStart.value;
    const endVal = inputEnd.value;
    const deptVal = selectDept.value;
    const statusVal = selectStatus.value.toLowerCase();

    // Verify date range inputs sanity
    if (startVal && endVal && new Date(startVal) > new Date(endVal)) {
      RKHealth.showToast('Start Date cannot exceed End Date.', 'warning');
      return;
    }

    // Filter appointments list
    const filtered = appointmentsList.filter(apt => {
      // Date filter
      const aptDate = new Date(apt.Date);
      const isAfterStart = !startVal || aptDate >= new Date(startVal);
      const isBeforeEnd = !endVal || aptDate <= new Date(endVal);

      // Dept filter
      const matchesDept = deptVal === 'all' || apt.Department === deptVal;

      // Status filter
      const matchesStatus = statusVal === 'all' || apt.Status.toLowerCase() === statusVal;

      return isAfterStart && isBeforeEnd && matchesDept && matchesStatus;
    });

    // Filter medications matching the time window
    const filteredMeds = medicationsList.filter(med => {
      const medStart = new Date(med.startDate);
      const medEnd = new Date(med.endDate);
      const filterStart = startVal ? new Date(startVal) : null;
      const filterEnd = endVal ? new Date(endVal) : null;

      const overlapsStart = !filterEnd || medStart <= filterEnd;
      const overlapsEnd = !filterStart || medEnd >= filterStart;

      let statusMatch = true;
      if (statusVal !== 'all') {
        const medStatus = med.status.toLowerCase();
        if (statusVal === 'completed') statusMatch = (medStatus === 'completed');
        else if (statusVal === 'scheduled') statusMatch = (medStatus === 'active');
        else if (statusVal === 'cancelled') statusMatch = (medStatus === 'paused');
      }

      return overlapsStart && overlapsEnd && statusMatch;
    });

    // Populate Report Preview Header
    const profile = RKHealth.getProfile();
    document.getElementById('print-user-name').textContent = profile.name;
    document.getElementById('print-user-role').textContent = profile.title;
    document.getElementById('sig-compiler-title').innerHTML = `
      ${profile.name}
      <div class="small text-secondary" style="font-weight: normal;">Authorizing Physician (Lic: ${profile.license})</div>
    `;

    document.getElementById('print-meta-dept').textContent = deptVal === 'all' ? 'All Departments' : deptVal;
    document.getElementById('print-meta-status').textContent = statusVal === 'all' ? 'All Statuses' : capitalize(statusVal);
    
    let periodText = 'All Time';
    if (startVal && endVal) {
      periodText = `${formatDateShort(startVal)} - ${formatDateShort(endVal)}`;
    } else if (startVal) {
      periodText = `From ${formatDateShort(startVal)}`;
    } else if (endVal) {
      periodText = `Until ${formatDateShort(endVal)}`;
    }
    document.getElementById('print-meta-period').textContent = periodText;
    document.getElementById('print-meta-compiled').textContent = new Date().toLocaleDateString('en-US');

    // Calculate dynamic statistical summary boxes
    let scheduled = 0, completed = 0, cancelled = 0;
    filtered.forEach(apt => {
      const status = apt.Status.toLowerCase();
      if (status === 'completed') completed++;
      else if (status === 'cancelled') cancelled++;
      else scheduled++;
    });

    document.getElementById('print-stat-total').textContent = filtered.length;
    document.getElementById('print-stat-scheduled').textContent = scheduled;
    document.getElementById('print-stat-completed').textContent = completed;
    document.getElementById('print-stat-cancelled').textContent = cancelled;

    // Populate appointments summary table lines
    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center text-secondary py-4 italic">No matching record segments found for selected period parameters.</td>
        </tr>
      `;
    } else {
      tbody.innerHTML = '';
      const sorted = [...filtered].sort((a, b) => new Date(`${a.date}T${a.time || '00:00'}`) - new Date(`${b.date}T${b.time || '00:00'}`));

      sorted.forEach(apt => {
        const rowHTML = `
          <tr>
            <td><strong>${apt.Id}</strong></td>
            <td>${apt.patient}</td>
            <td>${apt.Doctor}</td>
            <td>${apt.Department}</td>
            <td>${formatDate(apt.Date)} &bull; ${apt.Time}</td>
            <td><span class="fw-semibold text-uppercase small">${apt.Status}</span></td>
          </tr>
        `;
        tbody.insertAdjacentHTML('beforeend', rowHTML);
      });
    }

    // Populate medications table lines
    const medsTbody = document.getElementById('report-meds-tbody');
    if (filteredMeds.length === 0) {
      medsTbody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center text-secondary py-4 italic">No monitored medications recorded for this period.</td>
        </tr>
      `;
    } else {
      medsTbody.innerHTML = '';
      filteredMeds.forEach(med => {
        const rowHTML = `
          <tr>
            <td><strong>${med.id}</strong></td>
            <td>${med.patient}</td>
            <td>${med.drug}</td>
            <td>${med.dosage} &bull; ${med.frequency}</td>
            <td>${formatDate(med.startDate)} - ${formatDate(med.endDate)}</td>
            <td><span class="fw-semibold text-uppercase small">${med.status}</span></td>
          </tr>
        `;
        medsTbody.insertAdjacentHTML('beforeend', rowHTML);
      });
    }

    // Populate SOAP summaries section
    const soapContainer = document.getElementById('report-soap-container');
    const completedApts = filtered.filter(apt => apt.Status.toLowerCase() === 'completed');

    if (completedApts.length === 0) {
      soapContainer.innerHTML = `<p class="text-secondary small italic text-center mb-0">No completed patient consultation summaries in this report segment.</p>`;
    } else {
      soapContainer.innerHTML = '';
      completedApts.forEach(apt => {
        const soapText = generateSOAPTemplate(apt.patient, apt.notes, apt.Department);
        const soapHTML = `
          <div class="mb-4 pb-3 border-bottom" style="page-break-inside: avoid;">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <h6 class="fw-bold mb-0 text-dark">${apt.patient} &mdash; Visit Summary</h6>
              <span class="badge bg-secondary rounded-pill">${formatDate(apt.Date)}</span>
            </div>
            <div class="row g-2 text-secondary small mb-2">
              <div class="col-6"><strong>Physician:</strong> ${apt.Doctor}</div>
              <div class="col-6"><strong>Clinical Department:</strong> ${apt.Department}</div>
            </div>
            <div class="ps-2 border-start border-3 border-primary small text-secondary">
              <p class="mb-1"><strong>Subjective:</strong> ${soapText.subjective}</p>
              <p class="mb-1"><strong>Objective:</strong> ${soapText.objective}</p>
              <p class="mb-1"><strong>Assessment:</strong> ${soapText.assessment}</p>
              <p class="mb-0"><strong>Plan:</strong> ${soapText.plan}</p>
            </div>
          </div>
        `;
        soapContainer.insertAdjacentHTML('beforeend', soapHTML);
      });
    }

    // Toggle Preview Panel Views
    initialPanel.classList.add('d-none');
    previewSheet.classList.remove('d-none');
    
    // Enable print button
    btnPrint.disabled = false;

    RKHealth.showToast(`Report compiled successfully!`, 'success');
  });

  function generateSOAPTemplate(patient, notes, department) {
    const cleanNotes = notes && notes.trim() !== '' ? notes : "Routine post-consultation follow-up and diagnostics check.";
    return {
      subjective: `Patient complains of: "${cleanNotes}".`,
      objective: `Clinically stable. Vitals within typical limits for ${department} consult.`,
      assessment: `Progress consistent with secondary phase management. Symptoms resolved under therapeutic baseline.`,
      plan: `Maintain ongoing guidelines. Follow up as scheduled or PRN if symptoms exacerbate.`
    };
  }

  // Handle Print Button Click
  btnPrint.addEventListener('click', function() {
    window.print();
  });

  // Helpers
  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    const dateObj = new Date(dateStr);
    if (isNaN(dateObj.getTime())) return dateStr;
    return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatDateShort(dateStr) {
    if (!dateStr) return '';
    const dateObj = new Date(dateStr);
    if (isNaN(dateObj.getTime())) return dateStr;
    return dateObj.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' });
  }
});
