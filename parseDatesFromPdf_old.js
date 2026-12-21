/**
 * Parses dates from the PDF text
 * @param {string} pdfText - Text extracted from the PDF
 * @returns {string} - Parsed billing date or "N/A" if no date is found
 */
function parseDatesFromPdf(pdfText) {
  // Regular expressions for different date formats
  const billingDatePattern = /Billing\s+date[:\s]*([\d]{1,2}\s+[A-Za-z]{3}\s+[\d]{4})/i;
  const datePattern = /Date[:\s]*([\d]{1,2}\.[\d]{1,2}\.[\d]{4})/i;
  const invoiceDatePattern = /Invoice\s*Date:[\s\S]*?([A-Za-z]{3}\s+\d{1,2},\s+\d{4})/i;
  const dateOfIssuePattern = /Date\s+of\s+issue\s+([A-Za-z]+\s+\d{1,2},\s+\d{4})/i;
  const datePaidPattern = /Date\s+paid\s+([A-Za-z]+\s+\d{1,2},\s+\d{4})/i;
  const invoiceNoDatePattern = /Invoice\s+No\s+\d+\s+dated\s+([\d]{1,2}\.[\d]{1,2}\.[\d]{4})/i;
  const shortDatePattern = /Date[:\s]*([\d]{1,2}\/[\d]{1,2}\/[\d]{2})/i;
  const paymentDatePattern = /Payment\s+Date[:\s]*([\d]{1,2}\s+[A-Za-z]+\s+\d{4})/i;
  const factuurdatumPattern = /Factuurdatum[:\s]*([\d]{1,2}\s+[A-Za-z]+\s+\d{4})/i;

  // Специальная логика для Invoice Date (с пробелом или без)
  if (/Invoice\s*Date:/i.test(pdfText)) {
    // Извлекаем фрагмент текста после Invoice Date: (до 200 символов)
    const invoiceDateIndex = pdfText.search(/Invoice\s*Date:/i);
    const searchWindow = pdfText.slice(invoiceDateIndex, invoiceDateIndex + 200);
    const dateMatch = searchWindow.match(/[A-Za-z]{3}\s+\d{1,2},\s+\d{4}/);
    if (dateMatch) {
      return dateMatch[0].trim();
    }
  }

  // Попробуем остальные паттерны
  const datePatternsRegs = [
    billingDatePattern,
    datePattern,
    invoiceDatePattern,
    dateOfIssuePattern,
    datePaidPattern,
    invoiceNoDatePattern,
    shortDatePattern,
    paymentDatePattern,
    factuurdatumPattern
  ];

  for (const datePatternReg of datePatternsRegs) {
    const matchedBillingDate = pdfText.match(datePatternReg);
    if (matchedBillingDate) {
      return matchedBillingDate[1].trim(); // Return the matched date
    }
  }

  return "N/A";
}