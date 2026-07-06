# RK Health - Clinical Management Portal

RK Health is a professional, responsive clinical operations workspace designed for healthcare administrators and practitioners. The platform streamlines scheduling, tracks pharmacy recipes and durations, utilizes AI to transcribe raw logs into SOAP summaries, and provides printable analytics reports.

## Technology Stack
- **Structure**: HTML5 (semantic elements)
- **Styling**: CSS3 (vanilla CSS variables, animations, printing stylesheets) & Bootstrap 5
- **Icons**: Font Awesome 6 Free
- **Analytics Visuals**: Chart.js
- **Database**: Google Sheets (backend engine)
- **Sync Middleware**: Google Apps Script REST API
- **Local Fallback**: LocalStorage caching client

---

## Key Features

1. **Analytical Dashboard**:
   - High-level metric stats: Total appointments, unique patient counts, monitored pharmaceutical prescriptions, and report logs.
   - Interactive data graphs: Visualizing scheduler volumes, clinic departments, and medication states.
   - Recent appointments summary logs.

2. **Appointment Scheduling (CRUD)**:
   - Schedule slots with patient records, timestamps, assigned physician, and department designations.
   - Edit scheduler properties or cancel reservation slots.
   - Filter registries by string query, booking status (Scheduled, Completed, Cancelled), and clinical specialization.

3. **Medication Prescription Tracker (CRUD)**:
   - Catalog prescriptions, exact dosages, intake schedules (frequency), and duration bounds.
   - Dynamic patient completion calculation: Calculates ongoing course progress in percentages and displays remaining days.
   - Search records by medicine name, patient, or course status.

4. **AI Consultation Scribe**:
   - Paste raw clinical notes, practitioner logs, or checkup records.
   - Utilizes parsing rules (with template presets for cardiology, neurology, and dermatology checkups) to build a structured SOAP note (Subjective, Objective, Assessment, Plan).
   - In-app utility to copy SOAP markup to clipboard or print clinical cards.

5. **Analytical Reports**:
   - Filter clinic databases by date limits, status segments, and medical departments.
   - Renders a clean printable invoice layout with an active signature block.
   - Integrates print stylesheet directives (`@media print`) for clean PDF exports.

6. **System Configurations**:
   - Set practitioner metadata ( clinician name, credentials, license identifiers).
   - Test and configure the Google Apps Script Web App Deployment endpoint.
   - Factory Reset tool to wipe the client sandboxes back to sample defaults.

---

### Google Apps Script Setup Guide

To establish persistent cloud storage syncing (Google Sheets as the database), follow these steps:

### 1. Create Google Sheet
1. Open [Google Sheets](https://sheets.google.com) and create a blank spreadsheet.
2. Rename the spreadsheet to `RK Health Database`.
3. Create two worksheets (tabs) named:
   - **Appointments**
   - **Medications**

#### Required Sheet Column Structures:

**Appointments Sheet Columns:**
| Column A | Column B | Column C | Column D | Column E | Column F | Column G | Column H | Column I |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | `patient` | `phone` | `date` | `time` | `doctor` | `department` | `status` | `notes` |

**Medications Sheet Columns:**
| Column A | Column B | Column C | Column D | Column E | Column F | Column G | Column H |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | `patient` | `drug` | `dosage` | `frequency` | `startDate` | `endDate` | `status` |

### 2. Create Apps Script Endpoint
1. In the Google Sheet menu, navigate to **Extensions > Apps Script**.
2. Erase the default code and paste the complete codebase below:

```javascript
/**
 * RK Health - Google Apps Script Backend (Code.gs)
 */

function doGet(e) {
  var action = e.parameter.action;
  
  if (action === "ping") {
    return createJsonResponse(true, "pong", "Service is online");
  }
  
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet;
  
  try {
    if (action === "getAppointments") {
      sheet = ss.getSheetByName("Appointments");
      if (!sheet) {
        sheet = ss.insertSheet("Appointments");
        sheet.appendRow(["id", "patient", "phone", "date", "time", "doctor", "department", "status", "notes"]);
      }
      return createJsonResponse(true, "Appointments fetched successfully", readSheetData(sheet));
    } 
    else if (action === "getMedications") {
      sheet = ss.getSheetByName("Medications");
      if (!sheet) {
        sheet = ss.insertSheet("Medications");
        sheet.appendRow(["id", "patient", "drug", "dosage", "frequency", "startDate", "endDate", "status"]);
      }
      return createJsonResponse(true, "Medications fetched successfully", readSheetData(sheet));
    } 
    else {
      return createJsonResponse(false, "Invalid action parameter specified", null);
    }
  } catch (err) {
    return createJsonResponse(false, err.toString(), null);
  }
}

function doPost(e) {
  try {
    var postData = JSON.parse(e.postData.contents);
    var action = postData.action;
    var data = postData.data;
    
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet;
    
    if (action === "addAppointment" || action === "updateAppointment" || action === "deleteAppointment") {
      sheet = ss.getSheetByName("Appointments");
      if (!sheet) {
        sheet = ss.insertSheet("Appointments");
        sheet.appendRow(["id", "patient", "phone", "date", "time", "doctor", "department", "status", "notes"]);
      }
      
      if (action === "addAppointment") {
        sheet.appendRow([data.id, data.patient, data.phone, data.date, data.time, data.doctor, data.department, data.status, data.notes]);
        return createJsonResponse(true, "Appointment recorded in Sheet", data);
      } 
      else if (action === "updateAppointment") {
        var updated = updateRow(sheet, data.id, data);
        if (updated) {
          return createJsonResponse(true, "Appointment modified in Sheet", data);
        } else {
          return createJsonResponse(false, "Appointment record not found", null);
        }
      } 
      else if (action === "deleteAppointment") {
        var id = typeof data === 'object' ? data.id : data;
        var deleted = deleteRow(sheet, id);
        if (deleted) {
          return createJsonResponse(true, "Appointment cancelled in Sheet", id);
        } else {
          return createJsonResponse(false, "Appointment record not found", null);
        }
      }
    } 
    else if (action === "addMedication" || action === "updateMedication" || action === "deleteMedication") {
      sheet = ss.getSheetByName("Medications");
      if (!sheet) {
        sheet = ss.insertSheet("Medications");
        sheet.appendRow(["id", "patient", "drug", "dosage", "frequency", "startDate", "endDate", "status"]);
      }
      
      if (action === "addMedication") {
        sheet.appendRow([data.id, data.patient, data.drug, data.dosage, data.frequency, data.startDate, data.endDate, data.status]);
        return createJsonResponse(true, "Medication recorded in Sheet", data);
      } 
      else if (action === "updateMedication") {
        var updated = updateRow(sheet, data.id, data);
        if (updated) {
          return createJsonResponse(true, "Medication modified in Sheet", data);
        } else {
          return createJsonResponse(false, "Medication record not found", null);
        }
      } 
      else if (action === "deleteMedication") {
        var id = typeof data === 'object' ? data.id : data;
        var deleted = deleteRow(sheet, id);
        if (deleted) {
          return createJsonResponse(true, "Medication deleted from Sheet", id);
        } else {
          return createJsonResponse(false, "Medication record not found", null);
        }
      }
    } 
    else {
      return createJsonResponse(false, "Invalid action command", null);
    }
  } catch (err) {
    return createJsonResponse(false, err.toString(), null);
  }
}

function createJsonResponse(success, message, data) {
  var response = {
    success: success,
    message: message,
    data: data
  };
  return ContentService.createTextOutput(JSON.stringify(response))
                       .setMimeType(ContentService.MimeType.JSON);
}

function readSheetData(sheet) {
  var range = sheet.getDataRange();
  var values = range.getValues();
  if (values.length <= 1) return [];
  
  var headers = values[0];
  var list = [];
  
  for (var r = 1; r < values.length; r++) {
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      var val = values[r][c];
      if (val instanceof Date) {
        obj[headers[c]] = Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
      } else {
        obj[headers[c]] = val;
      }
    }
    list.push(obj);
  }
  return list;
}

function updateRow(sheet, id, data) {
  var range = sheet.getDataRange();
  var values = range.getValues();
  var headers = values[0];
  
  for (var r = 1; r < values.length; r++) {
    if (values[r][0] == id) {
      for (var c = 0; c < headers.length; c++) {
        var key = headers[c];
        if (data.hasOwnProperty(key)) {
          sheet.getRange(r + 1, c + 1).setValue(data[key]);
        }
      }
      return true;
    }
  }
  return false;
}

function deleteRow(sheet, id) {
  var range = sheet.getDataRange();
  var values = range.getValues();
  
  for (var r = 1; r < values.length; r++) {
    if (values[r][0] == id) {
      sheet.deleteRow(r + 1);
      return true;
    }
  }
  return false;
}
```

### 3. Deploy Web App
1. Click the **Deploy** button (top right of Apps Script workspace) and select **New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Fill out details:
   - **Description**: `RK Health API`
   - **Execute as**: `Me (your-email@gmail.com)`
   - **Who has access**: `Anyone` (Necessary for client requests without authentication header credentials).
4. Click **Deploy**. Authorize access requested by the script.
5. Copy the **Web App URL** provided (it ends with `/exec`).

### 4. Connect Web App to Portal
1. Open the RK Health application in your browser.
2. Navigate to **Settings** in the sidebar.
3. Paste the URL into the **Apps Script Deployment URL** field.
4. Click **Test Connection** to check connectivity, then click **Sync & Save**.
5. The connection status indicator in the bottom-left sidebar will change to **Sheets Connected**.

---

## Deployment (GitHub Pages)

To launch the portal live using GitHub Pages:
1. Initialize a git repository: `git init`
2. Create a remote repository on GitHub and link it: `git remote add origin <repo-url>`
3. Commit codebase files: `git add .` then `git commit -m "Initial commit"`
4. Push code: `git push -u origin main`
5. On the GitHub repository page, click **Settings > Pages**.
6. Under **Build and deployment**, select **Deploy from a branch**.
7. Set branch to `main` (or `master`) and directory `/ (root)`, then click **Save**.
8. In a few minutes, GitHub compiles and launches the application at: `https://<username>.github.io/<repo-name>/`

---

## Folder Structure

```text
RK-Health/
│
├── index.html               # Entry landing portal & launcher
├── dashboard.html           # Operations metrics & analytics dashboard
├── appointments.html        # Scheduler form & reservation list
├── medications.html         # Pharmacy trackers & progress timelines
├── ai-summary.html          # Generative SOAP clinical scribe
├── reports.html             # printable analytics summary report
├── settings.html            # User profile, backend URL, & theme selector
│
└── assets/
    ├── css/
    │   ├── style.css        # Base theme, variables, sidebars, & dark overrides
    │   ├── dashboard.css    # Stats cards & feed details
    │   ├── appointment.css  # Physician badges
    │   ├── medication.css  # Medication meters
    │   └── report.css       # Printable invoices layout
    └── js/
        ├── config.js        # Sync engine, layout injections, & global toasts
        ├── dashboard.js     # Calculations & Chart.js graph configurations
        ├── appointment.js   # Booking CRUD operations & validation
        ├── medication.js    # Pharmacy CRUD and progress loops
        ├── ai.js            # Scribe API wrapper & mock LLM delay
        ├── report.js        # Reports builder & SOAP summaries
        └── settings.js      # settings actions & theme updates
```

---

## Installation & Running Locally

1. **Clone or Download the Repository**:
   ```bash
   git clone https://github.com/your-username/rk-health.git
   cd rk-health
   ```
2. **Run a Local Web Server**:
   Since the application uses local javascript modules and relative page redirection, we recommend serving it over a local server:
   - **Using Python (3.x)**:
     ```bash
     python -m http.server 8000
     ```
   - **Using Node.js (http-server)**:
     ```bash
     npx http-server -p 8000
     ```
3. **Open the browser**:
   Navigate to `http://localhost:8000` to view the portal.

---

## Configuration

System settings are set locally inside settings or hardcoded in `assets/js/config.js`:
- `rk_health_api_url`: Stores the target Apps Script URL.
- `rk_health_profile`: Stores clinician profile details (Name, License, role).
- `rk_health_theme`: Defines the UI layout theme preference (`light` or `dark`).

---

## Screenshots Placeholders

- **Operations Dashboard**: `assets/images/screenshots/dashboard.png`
- **AI SOAP Scribe**: `assets/images/screenshots/scribe.png`
- **Printable reports**: `assets/images/screenshots/report.png`

---

## Future Improvements
- **Real AI LLM Integration**: Replace the `generatePatientSummary(rawNotes)` body in `ai.js` with a fetch calling real Gemini or OpenAI endpoints.
- **Advanced Role-Based Security**: Add OAuth logins for multiple practitioners.
- **Offline Sync Queuing**: Support offline CRUD operations that queue up and sync automatically when the connection restores.

---

## License

This project is licensed under the [MIT License](LICENSE) - see the LICENSE details. &copy; 2026 RK Health.
