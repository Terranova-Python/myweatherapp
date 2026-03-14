/**
 * widgets.js — Widget rendering components
 * 
 * Each function receives data and returns HTML string for a widget.
 * Uses WMO weather codes for icon mapping.
 * All rendering logic is isolated here for modularity.
 */

// ── WMO Weather Code → Emoji Icon Mapping ────────────────────────────────────
const WEATHER_ICONS = {
  0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
  45: '🌫️', 48: '🌫️',
  51: '🌦️', 53: '🌦️', 55: '🌧️',
  56: '🌨️', 57: '🌨️',
  61: '🌧️', 63: '🌧️', 65: '🌧️',
  66: '🌨️', 67: '🌨️',
  71: '🌨️', 73: '❄️', 75: '❄️',
  77: '❄️',
  80: '🌦️', 81: '🌧️', 82: '⛈️',
  85: '🌨️', 86: '🌨️',
  95: '⛈️', 96: '⛈️', 99: '⛈️'
};

const WEATHER_DESCRIPTIONS = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Foggy', 48: 'Rime fog',
  51: 'Light drizzle', 53: 'Drizzle', 55: 'Dense drizzle',
  56: 'Freezing drizzle', 57: 'Dense freezing drizzle',
  61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
  66: 'Freezing rain', 67: 'Heavy freezing rain',
  71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow',
  77: 'Snow grains',
  80: 'Rain showers', 81: 'Moderate showers', 82: 'Heavy showers',
  85: 'Snow showers', 86: 'Heavy snow showers',
  95: 'Thunderstorm', 96: 'Thunderstorm + hail', 99: 'Severe thunderstorm'
};

function getWeatherIcon(code) {
  return WEATHER_ICONS[code] || '🌡️';
}

function getWeatherDesc(code) {
  return WEATHER_DESCRIPTIONS[code] || 'Unknown';
}

// ── Widget Renderers ─────────────────────────────────────────────────────────

const Widgets = {
  /**
   * Current Weather widget
   */
  current(current) {
    const icon = getWeatherIcon(current.weather_code);
    const desc = getWeatherDesc(current.weather_code);
    const temp = Math.round(current.temperature_2m);
    const feelsLike = Math.round(current.apparent_temperature);
    const humidity = current.relative_humidity_2m;
    const wind = Math.round(current.wind_speed_10m);
    const cloudCover = current.cloud_cover;

    return `
      <div class="widget-title">Current Weather</div>
      <div class="current-main">
        <div class="current-icon">${icon}</div>
        <div>
          <div class="current-temp">${temp}°</div>
          <div class="current-condition">${desc}</div>
        </div>
        <div class="current-details">
          <div class="current-detail-row">Feels like ${feelsLike}°</div>
          <div class="current-detail-row">Humidity ${humidity}%</div>
          <div class="current-detail-row">Wind ${wind} mph</div>
          <div class="current-detail-row">Cloud cover ${cloudCover}%</div>
        </div>
      </div>
    `;
  },

  /**
   * AI Weather Briefing widget
   */
  aiBriefing(summary) {
    return `
      <div class="widget-title">AI Weather Briefing</div>
      <div class="ai-summary-text">${summary || '<span class="ai-loading">Generating briefing…</span>'}</div>
    `;
  },

  /**
   * Hourly Forecast widget — next 24 hours
   */
  hourly(hourlyData) {
    // Find the current hour index
    const now = new Date();
    let startIdx = 0;
    for (let i = 0; i < hourlyData.time.length; i++) {
      if (new Date(hourlyData.time[i]) >= now) {
        startIdx = i;
        break;
      }
    }

    // Take next 24 hours
    const items = [];
    for (let i = startIdx; i < Math.min(startIdx + 24, hourlyData.time.length); i++) {
      const time = new Date(hourlyData.time[i]);
      const hour = time.getHours();
      const label = i === startIdx ? 'Now' : `${hour % 12 || 12}${hour < 12 ? 'a' : 'p'}`;
      const icon = getWeatherIcon(hourlyData.weather_code[i]);
      const temp = Math.round(hourlyData.temperature_2m[i]);

      items.push(`
        <div class="hourly-item ${i === startIdx ? 'now' : ''}">
          <span>${label}</span>
          <span class="hourly-icon">${icon}</span>
          <span class="hourly-temp">${temp}°</span>
        </div>
      `);
    }

    return `
      <div class="widget-title">Hourly Forecast</div>
      <div class="hourly-scroll">${items.join('')}</div>
    `;
  },

  /**
   * 7-Day Forecast widget
   */
  forecast(dailyData) {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const allTemps = [...dailyData.temperature_2m_max, ...dailyData.temperature_2m_min];
    const globalMin = Math.min(...allTemps);
    const globalMax = Math.max(...allTemps);
    const range = globalMax - globalMin || 1;

    const rows = [];
    for (let i = 0; i < dailyData.time.length; i++) {
      const date = new Date(dailyData.time[i] + 'T00:00:00');
      const dayLabel = i === 0 ? 'Today' : dayNames[date.getDay()];
      const icon = getWeatherIcon(dailyData.weather_code[i]);
      const low = Math.round(dailyData.temperature_2m_min[i]);
      const high = Math.round(dailyData.temperature_2m_max[i]);
      const precip = dailyData.precipitation_probability_max[i];

      // Temperature bar positioning
      const barLeft = ((low - globalMin) / range) * 100;
      const barWidth = ((high - low) / range) * 100;

      rows.push(`
        <div class="forecast-day">
          <span class="forecast-day-name">${dayLabel}</span>
          <span class="forecast-day-icon">${icon}</span>
          <div class="forecast-bar-container">
            <span class="forecast-temp-low">${low}°</span>
            <div class="forecast-bar">
              <div class="forecast-bar-fill" style="left:${barLeft}%; width:${Math.max(barWidth, 4)}%"></div>
            </div>
            <span class="forecast-temp-high">${high}°</span>
          </div>
          <span class="forecast-precip">${precip}%</span>
        </div>
      `);
    }

    return `
      <div class="widget-title">7-Day Forecast</div>
      <div class="forecast-list">${rows.join('')}</div>
    `;
  },

  /**
   * Wind widget
   */
  wind(current) {
    const speed = Math.round(current.wind_speed_10m);
    const gusts = Math.round(current.wind_gusts_10m);
    const deg = current.wind_direction_10m;
    const dir = degToCompass(deg);

    return `
      <div class="widget-title">Wind</div>
      <div class="widget-value">${speed} <span style="font-size:0.9rem;font-weight:400">mph</span></div>
      <div class="widget-row"><span class="widget-label">Direction</span><span class="widget-data">${dir} (${deg}°)</span></div>
      <div class="widget-row"><span class="widget-label">Gusts</span><span class="widget-data">${gusts} mph</span></div>
    `;
  },

  /**
   * Air Quality widget
   */
  airQuality(aqData) {
    if (!aqData || !aqData.current) {
      return `
        <div class="widget-title">Air Quality</div>
        <div class="widget-sub">Data unavailable</div>
      `;
    }

    const aqi = aqData.current.us_aqi;
    const { label, cls } = getAQIInfo(aqi);

    return `
      <div class="widget-title">Air Quality</div>
      <div class="widget-value">${aqi}</div>
      <div class="aqi-badge ${cls}">${label}</div>
      <div class="widget-row" style="margin-top:8px"><span class="widget-label">PM2.5</span><span class="widget-data">${aqData.current.pm2_5 ?? '—'} µg/m³</span></div>
      <div class="widget-row"><span class="widget-label">PM10</span><span class="widget-data">${aqData.current.pm10 ?? '—'} µg/m³</span></div>
    `;
  },

  /**
   * UV Index widget
   */
  uvIndex(dailyData, hourlyData) {
    // Get today's max UV
    const uvMax = dailyData.uv_index_max[0];
    const { label, advice } = getUVInfo(uvMax);

    // Find current UV from hourly
    let currentUV = null;
    const now = new Date();
    if (hourlyData && hourlyData.uv_index) {
      for (let i = 0; i < hourlyData.time.length; i++) {
        if (new Date(hourlyData.time[i]) >= now) {
          currentUV = hourlyData.uv_index[i];
          break;
        }
      }
    }

    return `
      <div class="widget-title">UV Index</div>
      <div class="widget-value">${Math.round(uvMax)}</div>
      <div class="widget-sub">${label}</div>
      ${currentUV !== null ? `<div class="widget-row" style="margin-top:8px"><span class="widget-label">Current</span><span class="widget-data">${currentUV.toFixed(1)}</span></div>` : ''}
      <div class="widget-sub" style="margin-top:6px;font-size:0.8rem">${advice}</div>
    `;
  },

  /**
   * Sunrise / Sunset widget
   */
  sunriseSunset(dailyData) {
    const sunrise = dailyData.sunrise[0];
    const sunset = dailyData.sunset[0];

    const fmtTime = (iso) => {
      const d = new Date(iso);
      return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    };

    // Calculate daylight duration
    const sunriseMs = new Date(sunrise).getTime();
    const sunsetMs = new Date(sunset).getTime();
    const daylightMin = Math.round((sunsetMs - sunriseMs) / 60000);
    const hours = Math.floor(daylightMin / 60);
    const mins = daylightMin % 60;

    return `
      <div class="widget-title">Sunrise & Sunset</div>
      <div class="sun-times">
        <div class="sun-time">
          <span class="sun-time-label">☀️ Sunrise</span>
          <span class="sun-time-value">${fmtTime(sunrise)}</span>
        </div>
        <div class="sun-time">
          <span class="sun-time-label">🌙 Sunset</span>
          <span class="sun-time-value">${fmtTime(sunset)}</span>
        </div>
      </div>
      <div class="widget-sub" style="margin-top:10px">Daylight: ${hours}h ${mins}m</div>
    `;
  },

  /**
   * Precipitation widget
   */
  precipitation(dailyData, hourlyData) {
    const todayPrecip = dailyData.precipitation_probability_max[0];

    // Next few hours precipitation probability
    const now = new Date();
    let upcomingPrecip = [];
    if (hourlyData && hourlyData.precipitation_probability) {
      for (let i = 0; i < hourlyData.time.length; i++) {
        const t = new Date(hourlyData.time[i]);
        if (t >= now && upcomingPrecip.length < 6) {
          upcomingPrecip.push({
            hour: t.getHours(),
            prob: hourlyData.precipitation_probability[i]
          });
        }
      }
    }

    const barsHtml = upcomingPrecip.map(h => {
      const height = Math.max(h.prob, 2);
      const label = `${h.hour % 12 || 12}${h.hour < 12 ? 'a' : 'p'}`;
      return `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;flex:1">
        <span style="font-size:0.7rem;color:var(--text-dim)">${h.prob}%</span>
        <div style="width:100%;max-width:20px;height:60px;background:var(--border);border-radius:3px;position:relative;overflow:hidden">
          <div style="position:absolute;bottom:0;width:100%;height:${height}%;background:var(--text-dim);border-radius:3px"></div>
        </div>
        <span style="font-size:0.7rem;color:var(--text-dim)">${label}</span>
      </div>`;
    }).join('');

    return `
      <div class="widget-title">Precipitation</div>
      <div class="widget-value">${todayPrecip}%</div>
      <div class="widget-sub">Chance today</div>
      ${upcomingPrecip.length > 0 ? `<div style="display:flex;gap:4px;margin-top:12px">${barsHtml}</div>` : ''}
    `;
  },

  /**
   * Pressure widget
   */
  pressure(current) {
    const pressure = Math.round(current.surface_pressure);
    // Convert hPa to inHg for display
    const inHg = (pressure * 0.02953).toFixed(2);

    let trend = 'Normal';
    if (pressure > 1020) trend = 'High';
    else if (pressure < 1000) trend = 'Low';

    return `
      <div class="widget-title">Pressure</div>
      <div class="widget-value">${inHg} <span style="font-size:0.9rem;font-weight:400">inHg</span></div>
      <div class="widget-sub">${pressure} hPa</div>
      <div class="widget-row" style="margin-top:8px"><span class="widget-label">Level</span><span class="widget-data">${trend}</span></div>
    `;
  },

  /**
   * Visibility widget
   */
  visibility(hourlyData) {
    // Get current visibility
    const now = new Date();
    let vis = null;
    if (hourlyData && hourlyData.visibility) {
      for (let i = 0; i < hourlyData.time.length; i++) {
        if (new Date(hourlyData.time[i]) >= now) {
          vis = hourlyData.visibility[i];
          break;
        }
      }
    }

    if (vis === null) {
      return `
        <div class="widget-title">Visibility</div>
        <div class="widget-sub">Data unavailable</div>
      `;
    }

    // Open-Meteo returns visibility in meters
    const miles = (vis / 1609.34).toFixed(1);
    let label = 'Clear';
    if (miles < 1) label = 'Very poor';
    else if (miles < 3) label = 'Poor';
    else if (miles < 6) label = 'Moderate';
    else if (miles < 10) label = 'Good';

    return `
      <div class="widget-title">Visibility</div>
      <div class="widget-value">${miles} <span style="font-size:0.9rem;font-weight:400">mi</span></div>
      <div class="widget-sub">${label}</div>
    `;
  },

  /**
   * Humidity widget
   */
  humidity(current) {
    const humidity = current.relative_humidity_2m;
    let comfort = 'Comfortable';
    if (humidity > 70) comfort = 'Humid';
    else if (humidity > 60) comfort = 'Slightly humid';
    else if (humidity < 30) comfort = 'Dry';
    else if (humidity < 20) comfort = 'Very dry';

    return `
      <div class="widget-title">Humidity</div>
      <div class="widget-value">${humidity}<span style="font-size:0.9rem;font-weight:400">%</span></div>
      <div class="widget-sub">${comfort}</div>
    `;
  }
};

// ── Helper Functions ─────────────────────────────────────────────────────────

/**
 * Convert wind degrees to compass direction.
 */
function degToCompass(deg) {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
                'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}

/**
 * Get AQI label and CSS class.
 */
function getAQIInfo(aqi) {
  if (aqi <= 50) return { label: 'Good', cls: 'aqi-good' };
  if (aqi <= 100) return { label: 'Moderate', cls: 'aqi-moderate' };
  if (aqi <= 150) return { label: 'Unhealthy for Sensitive Groups', cls: 'aqi-unhealthy-sg' };
  if (aqi <= 200) return { label: 'Unhealthy', cls: 'aqi-unhealthy' };
  if (aqi <= 300) return { label: 'Very Unhealthy', cls: 'aqi-very-unhealthy' };
  return { label: 'Hazardous', cls: 'aqi-hazardous' };
}

/**
 * Get UV index label and sun safety advice.
 */
function getUVInfo(uv) {
  if (uv <= 2) return { label: 'Low', advice: 'No protection needed' };
  if (uv <= 5) return { label: 'Moderate', advice: 'Wear sunscreen outdoors' };
  if (uv <= 7) return { label: 'High', advice: 'Reduce sun exposure midday' };
  if (uv <= 10) return { label: 'Very High', advice: 'Extra protection needed' };
  return { label: 'Extreme', advice: 'Avoid outdoor sun exposure' };
}
