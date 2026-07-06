/**
 * RK Health - Dashboard Page Logic
 */

document.addEventListener('DOMContentLoaded', async function() {
  // Initialize common sidebar layout
  RKHealth.initLayout('dashboard');
  
  // Set Current Date in Header
  const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const currentFormattedDate = new Date().toLocaleDateString('en-US', dateOptions);
  const dateDisplay = document.getElementById('current-date-display');
  if (dateDisplay) {
    dateDisplay.textContent = currentFormattedDate;
  }

  // Load Database Records
  const appointments = await RKHealthAPI.fetchAppointments();
  const medications = await RKHealthAPI.fetchMedications();

  // Populate Dashboard Metrics
  populateMetrics(appointments, medications);

  // Populate Recent Appointments List
  populateRecentAppointments(appointments);

  // Setup Visual Analytics Charts
  initTrendChart(appointments);
  initDepartmentChart(appointments);
  initMedicationChart(medications);
});

/**
 * Calculates and prints dashboard high-level metric summaries
 */
function populateMetrics(appointments, medications) {
  // 1. Total Appointments
  const totalAppointments = appointments.length;
  document.getElementById('stats-total-appointments').textContent = totalAppointments;

  // 2. Unique Patients
  const patientSet = new Set();
  appointments.forEach(apt => { if (apt.patient) patientSet.add(apt.patient.trim().toLowerCase()); });
  medications.forEach(med => { if (med.patient) patientSet.add(med.patient.trim().toLowerCase()); });
  const totalPatients = patientSet.size || 0;
  document.getElementById('stats-total-patients').textContent = totalPatients;

  // 3. Monitored Medicines (Total)
  const totalMeds = medications.length;
  document.getElementById('stats-total-medicines').textContent = totalMeds;

  const activeMeds = medications.filter(med => med.status && med.status.toLowerCase() === 'active').length;

  // Medication compliance rate mock calculation
  const completedMeds = medications.filter(med => med.status && med.status.toLowerCase() === 'completed').length;
  const complianceRate = totalMeds > 0 ? Math.round(((activeMeds + completedMeds) / totalMeds) * 100) : 0;
  const complianceDisplay = document.getElementById('active-med-percent');
  if (complianceDisplay) {
    complianceDisplay.textContent = `${complianceRate}%`;
  }

  // 4. Reports Processed (Number of completed medical summaries/appointments)
  const completedApts = appointments.filter(apt => apt.Status && apt.Status.toLowerCase() === 'completed').length;
  document.getElementById('stats-total-reports').textContent = completedApts;
}

/**
 * Builds the recent appointments list in table view
 */
function populateRecentAppointments(appointments) {
  const tbody = document.getElementById('recent-appointments-tbody');
  if (!tbody) return;

  // Sort appointments by date & time descending to show newest first
  const sorted = [...appointments].sort((a, b) => {
    const dateA = new Date(`${a.date}T${a.time || '00:00'}`);
    const dateB = new Date(`${b.date}T${b.time || '00:00'}`);
    return dateB - dateA;
  });

  // Take first 5 recent records
  const recent = sorted.slice(0, 5);

  if (recent.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" class="text-center text-secondary py-4">No recent appointments scheduled.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = '';
  recent.forEach(apt => {
    // Generate initials for avatar
    const initials = apt.patient ? apt.patient.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'PT';
    
    // Status Badge
    let statusClass = 'status-badge-scheduled';
    if (apt.Status.toLowerCase() === 'completed') statusClass = 'status-badge-completed';
    if (apt.Status.toLowerCase() === 'cancelled') statusClass = 'status-badge-cancelled';

    const rowHTML = `
      <tr>
        <td>
          <div class="d-flex align-items-center gap-2">
            <div class="appointment-table-img">${initials}</div>
            <div>
              <span class="fw-semibold d-block">${apt.patient}</span>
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
      </tr>
    `;
    tbody.insertAdjacentHTML('beforeend', rowHTML);
  });
}

/**
 * Setup Appointment Trend Line Chart
 */
function initTrendChart(appointments) {
  const ctx = document.getElementById('appointmentsTrendChart');
  if (!ctx) return;

  // Group appointments by date
  const dateCounts = {};
  appointments.forEach(apt => {
    if (apt.Date) {
      dateCounts[apt.Date] = (dateCounts[apt.Date] || 0) + 1;
    }
  });

  // Sort dates
  const sortedDates = Object.keys(dateCounts).sort();
  const counts = sortedDates.map(date => dateCounts[date]);
  const formattedLabels = sortedDates.map(date => formatDateShort(date));

  // If we have sparse data, add some default labels for aesthetic padding
  const chartLabels = formattedLabels.length > 0 ? formattedLabels : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const chartData = counts.length > 0 ? counts : [0, 0, 0, 0, 0, 0, 0];

  new Chart(ctx, {
    type: 'line',
    data: {
      labels: chartLabels,
      datasets: [{
        label: 'Appointments scheduled',
        data: chartData,
        borderColor: '#0284c7',
        backgroundColor: 'rgba(2, 132, 199, 0.1)',
        borderWidth: 3,
        tension: 0.35,
        fill: true,
        pointBackgroundColor: '#0284c7',
        pointRadius: 4,
        pointHoverRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1,
            color: '#64748b',
            font: { family: 'Inter' }
          },
          grid: { color: '#f1f5f9' }
        },
        x: {
          ticks: {
            color: '#64748b',
            font: { family: 'Inter' }
          },
          grid: { display: false }
        }
      }
    }
  });
}

/**
 * Setup Department Doughnut Chart
 */
function initDepartmentChart(appointments) {
  const ctx = document.getElementById('departmentsChart');
  if (!ctx) return;

  // Group by department
  const deptCounts = {};
  appointments.forEach(apt => {
    if (apt.Department) {
      deptCounts[apt.Department] = (deptCounts[apt.Department] || 0) + 1;
    }
  });

  const labels = Object.keys(deptCounts);
  const data = Object.values(deptCounts);

  // Default color palette matching RK Health theme
  const colors = ['#0284c7', '#0d9488', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels.length > 0 ? labels : ['No Data'],
      datasets: [{
        data: data.length > 0 ? data : [1],
        backgroundColor: labels.length > 0 ? colors.slice(0, labels.length) : ['#e2e8f0'],
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            boxWidth: 12,
            padding: 15,
            font: { family: 'Inter', size: 11, weight: 500 },
            color: '#475569'
          }
        }
      },
      cutout: '65%'
    }
  });
}

/**
 * Setup Medication Compliance doughnut/pie Chart
 */
function initMedicationChart(medications) {
  const ctx = document.getElementById('medicationComplianceChart');
  if (!ctx) return;

  // Group medications by status
  let active = 0, completed = 0, paused = 0;
  medications.forEach(med => {
    const status = med.status ? med.status.toLowerCase() : '';
    if (status === 'active') active++;
    else if (status === 'completed') completed++;
    else if (status === 'paused') paused++;
  });

  const hasData = (active + completed + paused) > 0;

  new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Active Course', 'Course Completed', 'Paused Course'],
      datasets: [{
        data: hasData ? [active, completed, paused] : [0, 0, 1],
        backgroundColor: hasData ? ['#0284c7', '#10b981', '#f59e0b'] : ['#e2e8f0'],
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            boxWidth: 12,
            padding: 15,
            font: { family: 'Inter', size: 11, weight: 500 },
            color: '#475569'
          }
        }
      }
    }
  });
}

/**
 * Simple Date formatting helpers
 */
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
  return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
