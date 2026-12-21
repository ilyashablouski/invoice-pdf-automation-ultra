/**
 * Saves data to a Google Spreadsheet
 * @param {string} subject - Email subject
 * @param {Date} receivedDate - Date the email was received
 * @param {string} billingDate - Billing date from the PDF
 * @param {string} pdfUrl - URL of the saved PDF file
 */
function saveDataToSpreadsheet(subject, receivedDate, billingDate, pdfUrl) {
    const sheetName = "Data";
  
    // Get the spreadsheet
    const spreadsheetId = getOrCreateSpreadsheet(GOOGLE_DRIVE_FOLDER_ID);
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheet = spreadsheet.getSheetByName(sheetName);
  
    // Format the received date
    const formattedReceivedDate = Utilities.formatDate(receivedDate, Session.getScriptTimeZone(), "yyyy-MM-dd");
  
    // Append the data to the sheet
    sheet.appendRow([subject, formattedReceivedDate, billingDate, pdfUrl]);
    
    // Align all data in the sheet to the left
    const lastRow = sheet.getLastRow(); // Get the last row with data
    const lastColumn = sheet.getLastColumn(); // Get the last column with data
    const dataRange = sheet.getRange(1, 1, lastRow, lastColumn); // Select the entire data range
    dataRange.setHorizontalAlignment("left"); // Align all text to the left
}
  