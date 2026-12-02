const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    const err = new Error(`Open-Meteo request failed with status ${response.status}`);
    err.status = response.status;
    throw err;
  }
  return response.json();
}

function pickActivity(weatherCode, precipChance) {
  if (weatherCode >= 51 || precipChance >= 50) {
    return 'indoor: coffee, a movie, or a meal together';
  }
  return 'outdoor: a walk, a park visit, or a picnic';
}

async function getForecast(city) {
  const geo = await getJson(`${GEO_URL}?${new URLSearchParams({ name: city, count: '1' })}`);
  if (!geo.results || geo.results.length === 0) {
    const err = new Error(`City not found: ${city}`);
    err.status = 404;
    throw err;
  }
  const place = geo.results[0];

  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    temperature_unit: 'fahrenheit',
    timezone: 'auto',
    forecast_days: '3'
  });
  const forecast = await getJson(`${FORECAST_URL}?${params}`);
  const d = forecast.daily;

  const days = d.time.map((date, i) => ({
    date,
    weatherCode: d.weather_code[i],
    tempMaxF: d.temperature_2m_max[i],
    tempMinF: d.temperature_2m_min[i],
    precipChance: d.precipitation_probability_max[i],
    activity: pickActivity(d.weather_code[i], d.precipitation_probability_max[i])
  }));

  return { city: place.name, country: place.country, days };
}

module.exports = { getForecast };