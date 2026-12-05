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

function buildReason(owes, days, event, holiday) {
    const parts = [];
    if (owes) parts.push('You owe them a favor');
    if (days === null) parts.push('No interactions logged yet');
    else if (days > 0) parts.push(`No contact in ${days} days`);
    if (event) parts.push(`${event.name} is on ${event.date}`);
    if (holiday) parts.push(`${holiday.name} is ${holiday.date}`);
    return parts.join(' · ');
}

// picks the day with the lowest chance of rain (earliest day wins a tie)
function pickBestDay(forecast) {
    if (!forecast || !forecast.days || !forecast.days.length) return null;
    return forecast.days.reduce((best, day) =>
        (day.precipChance ?? 100) < (best.precipChance ?? 100) ? day : best
    );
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

// contactId is optional: if given, only that contact is suggested
async function getSuggestions(ownerId, country, contactId) {
    const filter = { owner: ownerId };
    if (contactId) filter._id = contactId;
    const contacts = await Contact.find(filter);
    if (contactId && contacts.length === 0) return null; // not found, or not this user's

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

  // look up all top contacts at the same time instead of one by one
  // (Ticketmaster calls are still spaced out by the throttle in eventService)
  return Promise.all(picked.map(async ({ contact, days }) => {
    const city = (contact.city || '').toLowerCase();
    const [forecast, events] = await Promise.all([
      tryOrNull(cached('weather:' + city, WEATHER_TTL, () => weatherService.getForecast(contact.city))),
      tryOrNull(cached('events:' + city, EVENTS_TTL, () => eventService.getEvents(contact.city)))
    ]);

    const bestDay = pickBestDay(forecast);

    return {
      contactId: contact._id,
      name: contact.name,
      city: contact.city,
      daysSinceLastInteraction: days,
      owes: contact.owes,
      reason: buildReason(contact.owes, days, events && events[0], nextHoliday),
      activity: bestDay ? { date: bestDay.date, idea: bestDay.activity, tempMaxF: bestDay.tempMaxF, precipChance: bestDay.precipChance } : null,
      event: events && events.length ? events[0] : null,
      holiday: nextHoliday
    };
  }));
}

module.exports = { getSuggestions, rankContacts };