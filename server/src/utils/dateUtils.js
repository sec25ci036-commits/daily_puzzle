const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 86400000;

// Days since epoch, counted in IST. Changes at midnight IST.
function getDayNumber(now = Date.now()) {
  return Math.floor((now + IST_OFFSET_MS) / DAY_MS);
}

// 'YYYY-MM-DD' for a day number (the IST calendar date)
function dayNumberToDate(dayNumber) {
  return new Date(dayNumber * DAY_MS).toISOString().slice(0, 10);
}

function dateToDayNumber(dateStr) {
  return Math.floor(Date.parse(`${dateStr}T00:00:00Z`) / DAY_MS);
}

module.exports = { getDayNumber, dayNumberToDate, dateToDayNumber };
