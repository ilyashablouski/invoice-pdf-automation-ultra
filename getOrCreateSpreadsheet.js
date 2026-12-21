/**
 * Gets or creates a Google Spreadsheet in the specified folder
 * @param {string} folderId - ID of the folder where the spreadsheet should be created
 * @returns {string} - ID of the spreadsheet
 */
function getOrCreateSpreadsheet(folderId) {
    const folder = DriveApp.getFolderById(folderId);
    const files = folder.getFilesByName(GOOGLE_SHEET_NAME);
  
    if (files.hasNext()) {
      // If the spreadsheet already exists, return its ID
      const file = files.next();
      return file.getId();
    } else {
      // Create a new spreadsheet in the specified folder
      const spreadsheet = SpreadsheetApp.create(GOOGLE_SHEET_NAME);
      const file = DriveApp.getFileById(spreadsheet.getId());
      folder.addFile(file);
      DriveApp.getRootFolder().removeFile(file); // Remove from root folder
  
      // Add the "Data" sheet with headers
      const sheet = spreadsheet.getSheets()[0]; // Get the default sheet
      sheet.setName("Data"); // Rename it to "Data"
      sheet.appendRow(["Subject", "Date of received email", "Billing date", "Link"]);
  
      // Make the headers bold
      const headerRange = sheet.getRange(1, 1, 1, 4); // Select the first row (4 columns)
      headerRange.setFontWeight("bold"); // Set font weight to bold
  
      return spreadsheet.getId();
    }
}
  