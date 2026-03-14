const express = require('express');
const fetch = require('node-fetch');
const path = require('path');
const fs = require('fs');
const { OpenAI } = require('openai');
const { SYSTEM_PROMPT, buildUserPrompt, formatForecastForPrompt } = require('./prompts/weather-summary');

// ── Load config ──────────────────────────────────────────────────────────────
const configPath = path.join(__dirname, 'config.json');
let config;
try {
  config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
} catch (err) {
  console.error('Could not read config.json. Make sure it exists in the project root.');
  process.exit(1);
}

const PORT = config.port || 3000;
const OPENAI_KEY = config.openai_api_key;

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── OpenAI client ────────────────────────────────────────────────────────────
let openai;
if (OPENAI_KEY && OPENAI_KEY !== 'YOUR_OPENAI_API_KEY_HERE') {
  openai = new OpenAI({ apiKey: OPENAI_KEY });
}

// ── Geocode using Open-Meteo geocoding API (free, no key) ────────────────────
async function geocode(location) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1&language=en&format=json`;
  const res = await fetch(url);
  const data = await res.json();
  if (!data.results || data.results.length === 0) {
    throw new Error('Location not found');
  }
  const r = data.results[0];
  return {
    lat: r.latitude,
    lon: r.longitude,
    name: r.name,
    admin: r.admin1 || '',
    country: r.country || '',
    timezone: r.timezone || 'auto'
  };
}

// ── Fetch all weather data from Open-Meteo ───────────────────────────────────
async function getWeatherData(lat, lon, timezone) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    timezone: timezone || 'auto',
    // Current weather
    current: [
      'temperature_2m', 'relative_humidity_2m', 'apparent_temperature',
      'weather_code', 'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m',
      'surface_pressure', 'cloud_cover', 'is_day'
    ].join(','),
    // Hourly forecast (next 48h)
    hourly: [
      'temperature_2m', 'weather_code', 'precipitation_probability',
      'wind_speed_10m', 'uv_index', 'visibility'
    ].join(','),
    // Daily forecast (7 days)
    daily: [
      'weather_code', 'temperature_2m_max', 'temperature_2m_min',
      'sunrise', 'sunset', 'precipitation_probability_max',
      'wind_speed_10m_max', 'wind_gusts_10m_max', 'uv_index_max'
    ].join(','),
    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph',
    precipitation_unit: 'inch',
    forecast_days: 7
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params}`;
  const res = await fetch(url);
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Open-Meteo API error: ${res.status} - ${errBody}`);
  }
  return res.json();
}

// ── Fetch Air Quality from Open-Meteo ────────────────────────────────────────
async function getAirQuality(lat, lon, timezone) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    timezone: timezone || 'auto',
    current: 'us_aqi,pm2_5,pm10'
  });

  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?${params}`;
  const res = await fetch(url);
  if (!res.ok) return null; // Non-critical, return null on failure
  return res.json();
}

// ── API Route: /api/weather?location=CityName ────────────────────────────────
app.get('/api/weather', async (req, res) => {
  const location = req.query.location;
  if (!location) {
    return res.status(400).json({ error: 'Missing location parameter' });
  }

  try {
    // 1. Geocode the location
    const geo = await geocode(location);

    // 2. Fetch weather + air quality in parallel
    const [weather, airQuality] = await Promise.all([
      getWeatherData(geo.lat, geo.lon, geo.timezone),
      getAirQuality(geo.lat, geo.lon, geo.timezone)
    ]);

    // 3. Return combined response
    res.json({
      location: geo,
      weather,
      airQuality
    });
  } catch (err) {
    console.error('Weather API error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── API Route: /api/summary ──────────────────────────────────────────────────
app.post('/api/summary', async (req, res) => {
  if (!openai) {
    return res.json({
      summary: 'AI briefing unavailable — add your OpenAI API key to config.json to enable this feature.'
    });
  }

  const { location, dailyForecast } = req.body;
  if (!location || !dailyForecast) {
    return res.status(400).json({ error: 'Missing location or dailyForecast' });
  }

  try {
    const forecastText = formatForecastForPrompt(dailyForecast);
    const userPrompt = buildUserPrompt(location, forecastText);

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: 200,
      temperature: 0.7
    });

    const summary = completion.choices[0]?.message?.content?.trim() || 'Unable to generate summary.';
    res.json({ summary });
  } catch (err) {
    console.error('AI summary error:', err.message);
    res.json({ summary: 'Could not generate AI briefing at this time.' });
  }
});

// ── Start server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Weather Dashboard running at http://localhost:${PORT}`);
  if (!openai) {
    console.log('Note: AI briefing disabled — set openai_api_key in config.json');
  }
});
