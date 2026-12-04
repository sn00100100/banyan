const { Contact } = require('../models');
const weatherService = require('./weatherService');
const eventService = require('./eventService');
const holidayService = require('./holidayService');

const DAYS_BEFORE_DUE = 14;
const MAX_SUGGESTIONS = 3;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

async function tryOrNull(promise) {
  try {
    return await promise;
  } catch (err) {
    return null;
  }
}

function daysSince(date) {
  if (!date) return null;
  return Math.floor((Date.now() - new Date(date)) / MS_PER_DAY);
}

function buildReason(owes, days) {
  if (owes) return 'You owe them a favor';
  if (days === null) return 'No interactions logged yet';
  return `No contact in ${days} days`;
}

async function getSuggestions(ownerId, country) {
  const contacts = await Contact.find({ owner: ownerId });

  const picked = contacts
    .map(c => ({ contact: c, days: daysSince(c.lastInteractionAt) }))
    .filter(x => x.contact.owes || x.days === null || x.days >= DAYS_BEFORE_DUE)
    .sort((a, b) => (b.days ?? 99999) - (a.days ?? 99999))
    .slice(0, MAX_SUGGESTIONS);

  const holidays = await tryOrNull(holidayService.getNextHolidays(country));
  const nextHoliday = holidays && holidays.length ? holidays[0] : null;

  const suggestions = [];
  for (const { contact, days } of picked) {
    const forecast = await tryOrNull(weatherService.getForecast(contact.city));
    const events = await tryOrNull(eventService.getEvents(contact.city));

    suggestions.push({
      contactId: contact._id,
      name: contact.name,
      city: contact.city,
      daysSinceLastInteraction: days,
      owes: contact.owes,
      reason: buildReason(contact.owes, days),
      activity: forecast ? forecast.days[0].activity : null,
      event: events && events.length ? events[0] : null,
      holiday: nextHoliday
    });
  }

  return suggestions;
}

module.exports = { getSuggestions };