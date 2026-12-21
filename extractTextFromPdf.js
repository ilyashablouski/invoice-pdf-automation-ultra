/**
 * Extracts text from a PDF attachment using OCR
 * @param {Blob} pdfAttachment - PDF attachment as a Blob
 * @returns {string} - Extracted text from the PDF
 */
function extractTextFromPdf(pdfAttachment) {
    // Create a temporary file in Google Drive
    const tempFile = DriveApp.createFile(pdfAttachment.setContentType("application/pdf"));
  
    // Open the file as a Google Doc to extract text
    const docFile = Drive.Files.copy({ mimeType: "application/vnd.google-apps.document" }, tempFile.getId());
    const doc = DocumentApp.openById(docFile.id);
    const text = doc.getBody().getText();
  
    // Delete the temporary files
    DriveApp.getFileById(tempFile.getId()).setTrashed(true);
    Drive.Files.remove(docFile.id);
  
    return text;
}