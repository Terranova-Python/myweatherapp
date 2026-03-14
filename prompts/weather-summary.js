/**
 * Weather Summary AI Prompts
 * 
 * Centralizes all prompt templates for the AI weather briefing.
 * Uses Open-Meteo WMO weather codes for condition descriptions.
 * 
 * Tone: Clear, helpful, conversational — like a clean dashboard insight.
 * Length: 2-3 sentences max.
 */

// ── WMO Weather Code descriptions ───────────────────────────────────────────
const WMO_CODES = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Foggy', 48: 'Depositing rime fog',
  51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle',
  56: 'Light freezing drizzle', 57: 'Dense freezing drizzle',
  61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
  66: 'Light freezing rain', 67: 'Heavy freezing rain',
  71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow',
  77: 'Snow grains',
  80: 'Slight rain showers', 81: 'Moderate rain showers', 82: 'Violent rain showers',
  85: 'Slight snow showers', 86: 'Heavy snow showers',
  95: 'Thunderstorm', 96: 'Thunderstorm with slight hail', 99: 'Thunderstorm with heavy hail'
};

function describeWeatherCode(code) {
  return WMO_CODES[code] || 'Unknown';
}

// ── System prompt ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are a concise, helpful weather assistant that gives short, 
clear summaries of the weekly forecast. Your tone is calm, informative, and direct — 
like a clean dashboard insight widget.

Rules:
1. Keep summaries to 2-3 sentences max.
2. Mention the temperature range for the week.
3. Highlight the best day to be outdoors and why.
4. If severe weather is expected, mention it first — calmly.
5. Use natural language. No jargon.
6. Reference specific days by name (Monday, Tuesday…).
7. If conditions are mostly uniform, keep it extra short.
8. Use Fahrenheit for temperatures.`;

// ── User prompt template ─────────────────────────────────────────────────────
const USER_PROMPT_TEMPLATE = `Here is the 7-day forecast for {{location}}:

{{forecastData}}

Summarize this week's weather in 2-3 clear sentences. Mention the temperature range,
the best day for outdoor activities, and anything worth preparing for.`;

/**
 * Build the user prompt by injecting location and forecast data.
 */
function buildUserPrompt(location, forecastData) {
  return USER_PROMPT_TEMPLATE
    .replace('{{location}}', location)
    .replace('{{forecastData}}', forecastData);
}

/**
 * Format daily forecast array into readable text for the AI prompt.
 * Expects an array of objects with: date, tempMax, tempMin, weatherCode,
 * precipProbability, windSpeedMax
 */
function formatForecastForPrompt(dailyForecasts) {
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  
  return dailyForecasts.map(day => {
    const date = new Date(day.date + 'T00:00:00');
    const dayName = dayNames[date.getDay()];
    const condition = describeWeatherCode(day.weatherCode);
    return `${dayName}: High ${Math.round(day.tempMax)}°F / Low ${Math.round(day.tempMin)}°F — ${condition}, ` +
           `${day.precipProbability}% chance of precipitation, wind up to ${Math.round(day.windSpeedMax)} mph`;
  }).join('\n');
}

module.exports = {
  SYSTEM_PROMPT,
  buildUserPrompt,
  formatForecastForPrompt,
  describeWeatherCode,
  WMO_CODES
};
