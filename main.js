 function processEmailsAndSaveToSpreadsheet() {
  // Get all unread emails with attachments
  const threads = GmailApp.search("is:unread has:attachment");
  if(threads.length === 0) return;

  const rootFolder = DriveApp.getFolderById(GOOGLE_DRIVE_FOLDER_ID);
  
  // Convert the array of threads into a flat array of messages
  const messages = threads.flatMap(thread => thread.getMessages());

  // Process each message
  messages.forEach(message => {
    const attachments = message.getAttachments(); // Get attachments from the email
    const subject = message.getSubject(); // Email subject
    const messageId = message.getId(); // Для логирования
    const receivedDate = message.getDate(); // Date the email was received
    const year = receivedDate.getFullYear().toString(); // Year
    const monthNumber = String(receivedDate.getMonth() + 1).padStart(2, '0'); // Month number
    const monthAbbreviation = getMonthAbbreviation(receivedDate.getMonth()); // Month abbreviation

    // Create folder structure: year/month (e.g., 2023/09/Sep)
    const yearFolder = getOrCreateFolder(rootFolder, year);
    const monthFolderName = `${monthNumber}/${monthAbbreviation}`;
    const monthFolder = getOrCreateFolder(yearFolder, monthFolderName);

    attachments.forEach(attachment => {
      if (attachment.getContentType() === "application/pdf") {
        // Save the PDF file in the "Month" folder
        const pdfFile = monthFolder.createFile(attachment);
        const pdfUrl = pdfFile.getUrl(); // Get the URL of the saved PDF

        // Extract text from the PDF attachment
        const pdfText = extractTextFromPdf(attachment);

        // Parse dates from the PDF text
        const parsedBillingDate = parseDatesFromPdf(pdfText, subject, messageId);
        
        if (parsedBillingDate !== "N/A") {
          // Обработка найденной даты (сохранение в папку, таблицу и т.д.)
          console.log("Found date:", parsedBillingDate);
        }

        // Save data to Google Spreadsheet
        saveDataToSpreadsheet(subject, receivedDate, parsedBillingDate, pdfUrl, GOOGLE_DRIVE_FOLDER_ID);
      }
    });

    // Mark the email as read
    message.markRead();
  });
}