// === Глобальные константы (создаются один раз) ===
const REGEX_PATTERNS = [
  /Date[:\s]*([\d]{1,2}\.[\d]{1,2}\.[\d]{4})/i,
  /Date[:\s]*([\d]{1,2}\/[\d]{1,2}\/[\d]{2})/i,
  /Due\s+Date\s+(\d{4}-\d{1,2}-\d{1,2})/i,
  /Issue\s+Date\s+(\d{4}-\d{1,2}-\d{1,2})/i,
  /Billing\s+date[:\s]*([\d]{1,2}\s+[A-Za-z]{3}\s+[\d]{4})/i,
  /Invoice\s+No\s+\d+\s+dated\s+([\d]{1,2}\.[\d]{1,2}\.[\d]{4})/i,
  /Payment\s+Date[:\s]*([\d]{1,2}\s+[A-Za-z]+\s+\d{4})/i,
  /Factuurdatum[:\s]*([\d]{1,2}\s+[A-Za-z]+\s+\d{4})/i,
  /Data\s*[:\s]*([\d]{1,2}\.[\d]{1,2}\.[\d]{4})/i,
  /Data\s+płatności\s*[:\s]*([\d]{1,2}\.[\d]{1,2}\.[\d]{4})/i,
  /dated\s+(\d{4}-\d{1,2}-\d{1,2})/i,
  /Credit\s+memo\s+date:\s*(\d{1,2}\s+[A-Za-z]+\s+\d{4})/i,
  /Date\s+of\s+payment\s*[:\s]*(\d{1,2}\/\d{1,2}\/\d{4})/i,
  /Invoice\s+Date\s*[—\-]\s*(\d{1,2}\s+[A-Za-z]+\s+\d{4})/i,
  /Date[:\s]+([A-Za-z]+\s+\d{1,2},\s+\d{4})/i,
  /Date\s+of\s+issue\s+([A-Za-z]+\s+\d{1,2},\s+\d{4})/i,
  /Date\s+paid\s+([A-Za-z]+\s+\d{1,2},\s+\d{4})/i,
  /Invoice\s*Date:[\s\S]*?([A-Za-z]{3}\s+\d{1,2},\s+\d{4})/i
];

const RUSSIAN_DATE_PATTERN = /(\d{1,2})\s+(январ[яь]|феврал[яь]|марта?|апрел[яь]|ма[яй]|июн[яь]|июл[яь]|августа?|сентябр[яь]|октябр[яь]|ноябр[яь]|декабр[яь])\s+(\d{4})/i;
const EFFECTIVE_DATE_KEYWORD = /Effective\s+Date/i;

// === Настройка логирования (замените на реальный ID таблицы) ===
const UNKNOWN_DATES_LOG_ID = "1r529WH4EQkkbtro4Kpg-INWw0mmU3RlZ2TTdsrjhBGg"; // Например: "1aBcDeFgHiJkLmNoPqRsTuVwXyZ123456"

/**
 * Логирует фрагменты текста, где дата не была найдена
 * @param {string} subject - Тема письма
 * @param {string} snippet - Первые 200 символов текста PDF
 * @param {string} messageId - Уникальный ID письма (для отслеживания)
 */
function logUnknownDate(subject, snippet, messageId) {
  if (!UNKNOWN_DATES_LOG_ID) return;

  try {
    const ss = SpreadsheetApp.openById(UNKNOWN_DATES_LOG_ID);
    let sheet = ss.getSheetByName("Unknown Dates");

    // Создаём лист, если его нет
    if (!sheet) {
      sheet = ss.insertSheet("Unknown Dates");
      sheet.appendRow(["Timestamp", "Subject", "Snippet", "Message ID"]);
    }

    // Добавляем строку
    sheet.appendRow([
      new Date().toISOString(),
      subject || "(no subject)",
      snippet.replace(/\n/g, " ").substring(0, 300),
      messageId || "unknown"
    ]);
  } catch (e) {
    console.error("Failed to write to log spreadsheet:", e);
  }
}

/**
 * Парсит дату из текста PDF
 * @param {string} pdfText - Текст, извлечённый из PDF
 * @param {string} subject - Тема письма (для логирования)
 * @param {string} messageId - ID письма (для логирования)
 * @returns {string} Найденная дата или "N/A"
 */
function parseDatesFromPdf(pdfText, subject = "", messageId = "") {
  // Быстрая проверка: есть ли ключевые слова?
  if (!/(date|dated|invoice|billing|payment|issue|effective|data|factuurdatum|credit\s+memo)/i.test(pdfText)) {
    logUnknownDate(subject, pdfText.substring(0, 200), messageId);
    return "N/A";
  }

  // Специальная логика: Invoice Date
  if (/Invoice\s*Date:/i.test(pdfText)) {
    const invoiceDateIndex = pdfText.search(/Invoice\s*Date:/i);
    if (invoiceDateIndex !== -1) {
      const searchWindow = pdfText.slice(invoiceDateIndex, invoiceDateIndex + 200);
      const dateMatch = searchWindow.match(/[A-Za-z]{3}\s+\d{1,2},\s+\d{4}/);
      if (dateMatch) return dateMatch[0].trim();
    }
  }

  // Специальная логика: Effective Date + дата на следующей строке
  const effectiveDateIndex = pdfText.search(EFFECTIVE_DATE_KEYWORD);
  if (effectiveDateIndex !== -1) {
    const end = Math.min(effectiveDateIndex + 300, pdfText.length);
    const afterText = pdfText.substring(effectiveDateIndex, end);
    const slashDateMatch = afterText.match(/(\d{1,2}\/\d{1,2}\/\d{4})/);
    if (slashDateMatch) return slashDateMatch[1].trim();
  }

  // Общие паттерны
  for (const pattern of REGEX_PATTERNS) {
    const match = pdfText.match(pattern);
    if (match) return match[1].trim();
  }

  // Русские даты: 9 апреля 2025
  const russianMatch = pdfText.match(RUSSIAN_DATE_PATTERN);
  if (russianMatch) {
    return `${russianMatch[1]} ${russianMatch[2]} ${russianMatch[3]}`.trim();
  }

  // Если дата не найдена — логируем
  logUnknownDate(subject, pdfText.substring(0, 200), messageId);

  return "N/A";
}