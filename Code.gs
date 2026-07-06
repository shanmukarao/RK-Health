/**
 * RK Health - Google Apps Script Backend (Code.gs)
 * 
 * Instructions:
 * 1. Create a Google Sheet and name two tabs "Appointments" and "Medications".
 * 2. Paste this code into Extensions > Apps Script and save.
 * 3. Deploy as a Web App: 
 *    - Execute as: "Me"
 *    - Who has access: "Anyone"
 * 4. Paste the deployment URL into the RK Health settings configuration.
 */

// Central Request Router for both GET and POST requests
function processAction(action, data) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet;
  
  if (action === "ping") {
    return createJsonResponse(true, "pong", "Service is online");
  }
  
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
  else if (action === "addAppointment" || action === "updateAppointment" || action === "deleteAppointment") {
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
    return createJsonResponse(false, "Invalid action command: " + action, null);
  }
}

// Handle GET requests
function doGet(e) {
  try {
    var action = e.parameter.action;
    var data = null;
    if (e.parameter.data) {
      data = JSON.parse(e.parameter.data);
    }
    return processAction(action, data);
  } catch (err) {
    return createJsonResponse(false, "doGet error: " + err.toString(), null);
  }
}

// Handle POST requests
function doPost(e) {
  try {
    var action, data;
    if (e.postData && e.postData.contents) {
      var postData = JSON.parse(e.postData.contents);
      action = postData.action;
      data = postData.data;
    } else {
      action = e.parameter.action;
      if (e.parameter.data) {
        data = JSON.parse(e.parameter.data);
      }
    }
    return processAction(action, data);
  } catch (err) {
    return createJsonResponse(false, "doPost error: " + err.toString(), null);
  }
}

// Utility: Build output JSON with CORS configurations
function createJsonResponse(success, message, data) {
  var response = {
    success: success,
    message: message,
    data: data
  };
  return ContentService.createTextOutput(JSON.stringify(response))
                       .setMimeType(ContentService.MimeType.JSON);
}

// Utility: Parse sheet range to JSON Array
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
        if (headers[c] === "time") {
          obj[headers[c]] = Utilities.formatDate(val, Session.getScriptTimeZone(), "HH:mm");
        } else {
          obj[headers[c]] = Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
        }
      } else {
        obj[headers[c]] = val;
      }
    }
    list.push(obj);
  }
  return list;
}

// Utility: Search and replace a row matching unique ID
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

// Utility: Search and delete a row matching unique ID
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
