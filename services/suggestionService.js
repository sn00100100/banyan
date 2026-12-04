const { Contact } = require('../models');
const weatherService = require('./weatherService');
const eventService = require('./eventService');
const holidayService = require('./holidayService');
const bondService = require('./bondService');
const { cached } = require('./cache');

const MAX_SUGGESTIONS = 5; // team doc: outside API data for the top 5 only
const MS_PER_DAY = 1000 * 60 * 60 * 24;
const WEATHER_TTL = 30 * 60 * 1000; // 30 mins
const EVENTS_TTL = 30 * 60 * 1000;
const HOLIDAYS_TTL = 12 * 60 * 60 * 1000; // 12 hrs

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

// owes a favor first, then longest since last contact (never = oldest),
// then lowest bond score
function rankContacts(contacts) {
    return [...contacts].sort((a, b) => {
        if (a.owes !== b.owes) return a.owes ? -1 : 1;

        const timeA = a.lastInteractionAt ? new Date(a.lastInteractionAt).getTime() : 0;
        const timeB = b.lastInteractionAt ? new Date(b.lastInteractionAt).getTime() : 0;
        if (timeA !== timeB) return timeA - timeB;

        return (a.bondScore ?? 0) - (b.bondScore ?? 0);
    });
}

async function getSuggestions(ownerId, country) {
  const contacts = await Contact.find({ owner: ownerId });

  // recalculate each bond first so owes, bondScore and lastInteractionAt are current
  await Promise.all(contacts.map(async contact => {
    const bond = await tryOrNull(bondService.getBond(ownerId, contact._id));
    if (!bond) return;
    contact.owes = bond.owes;
    contact.bondScore = bond.score;
    contact.stage = bond.stage;
    contact.lastInteractionAt = bond.lastInteractionAt;
  }));

  const picked = rankContacts(contacts)
    .slice(0, MAX_SUGGESTIONS)
    .map(contact => ({ contact, days: daysSince(contact.lastInteractionAt) }));

  const holidays = await tryOrNull(
    cached('holidays:' + country, HOLIDAYS_TTL, () => holidayService.getNextHolidays(country))
  );

  const nextHoliday = holidays && holidays.length ? holidays[0] : null;

  const suggestions = [];
  for (const { contact, days } of picked) {
    const city = (contact.city || '').toLowerCase();
    const forecast = await tryOrNull(
      cached('weather:' + city, WEATHER_TTL, () => weatherService.getForecast(contact.city))
    );
    const events = await tryOrNull(
      cached('events:' + city, EVENTS_TTL, () => eventService.getEvents(contact.city))
    );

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

module.exports = { getSuggestions, rankContacts };