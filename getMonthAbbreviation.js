/**
 * Converts a month index to its abbreviation
 * @param {number} monthIndex - Month index (0-11)
 * @returns {string} - Month abbreviation (e.g., "Jan")
 */
function getMonthAbbreviation(monthIndex) {
    const monthAbbreviations = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", 
                                "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return monthAbbreviations[monthIndex];
}