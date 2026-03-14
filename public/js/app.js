/**
 * app.js — Main application controller
 * 
 * Orchestrates the search flow, data fetching, and widget rendering.
 * Manages transitions between the search screen and dashboard view.
 */

(function () {
  'use strict';

  // ── DOM References ───────────────────────────────────────────────────────
  const searchScreen   = document.getElementById('search-screen');
  const dashboard      = document.getElementById('dashboard');
  const searchInput    = document.getElementById('search-input');
  const searchBtn      = document.getElementById('search-btn');
  const searchError    = document.getElementById('search-error');
  const dashInput      = document.getElementById('dash-search-input');
  const dashSearchBtn  = document.getElementById('dash-search-btn');
  const locationLabel  = document.getElementById('location-label');
  const loading        = document.getElementById('loading');

  // Widget containers
  const widgetEls = {
    current:    document.getElementById('widget-current'),
    ai:         document.getElementById('widget-ai'),
    hourly:     document.getElementById('widget-hourly'),
    forecast:   document.getElementById('widget-forecast'),
    wind:       document.getElementById('widget-wind'),
    air:        document.getElementById('widget-air'),
    uv:         document.getElementById('widget-uv'),
    sun:        document.getElementById('widget-sun'),
    precip:     document.getElementById('widget-precip'),
    pressure:   document.getElementById('widget-pressure'),
    visibility: document.getElementById('widget-visibility'),
    humidity:   document.getElementById('widget-humidity')
  };

  // ── Event Listeners ──────────────────────────────────────────────────────

  // Landing page search
  searchBtn.addEventListener('click', () => doSearch(searchInput.value));
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') doSearch(searchInput.value);
  });

  // Dashboard search
  dashSearchBtn.addEventListener('click', () => doSearch(dashInput.value));
  dashInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') doSearch(dashInput.value);
  });

  // ── Main Search Flow ──────────────────────────────────────────────────────

  async function doSearch(query) {
    const location = query.trim();
    if (!location) return;

    // Clear previous error
    searchError.textContent = '';

    // Show loading
    showLoading(true);

    try {
      // 1. Fetch weather data from server
      const data = await API.fetchWeather(location);

      // 2. Transition to dashboard
      showDashboard(data.location);

      // 3. Render all widgets with weather data
      renderWidgets(data);

      // 4. Fetch AI summary asynchronously (non-blocking)
      fetchAndRenderAISummary(data);

    } catch (err) {
      // Show error on landing page if still visible
      searchError.textContent = err.message || 'Could not find that location.';
      showLoading(false);
    }
  }

  // ── Widget Rendering ──────────────────────────────────────────────────────

  function renderWidgets(data) {
    const { weather, airQuality } = data;

    // Current weather
    widgetEls.current.innerHTML = Widgets.current(weather.current);

    // AI briefing — show loading state initially
    widgetEls.ai.innerHTML = Widgets.aiBriefing(null);

    // Hourly forecast
    widgetEls.hourly.innerHTML = Widgets.hourly(weather.hourly);

    // 7-day forecast
    widgetEls.forecast.innerHTML = Widgets.forecast(weather.daily);

    // Wind
    widgetEls.wind.innerHTML = Widgets.wind(weather.current);

    // Air quality
    widgetEls.air.innerHTML = Widgets.airQuality(airQuality);

    // UV Index
    widgetEls.uv.innerHTML = Widgets.uvIndex(weather.daily, weather.hourly);

    // Sunrise / Sunset
    widgetEls.sun.innerHTML = Widgets.sunriseSunset(weather.daily);

    // Precipitation
    widgetEls.precip.innerHTML = Widgets.precipitation(weather.daily, weather.hourly);

    // Pressure
    widgetEls.pressure.innerHTML = Widgets.pressure(weather.current);

    // Visibility
    widgetEls.visibility.innerHTML = Widgets.visibility(weather.hourly);

    // Humidity
    widgetEls.humidity.innerHTML = Widgets.humidity(weather.current);

    // Hide loading
    showLoading(false);
  }

  /**
   * Fetch AI summary separately so it doesn't block widget rendering.
   */
  async function fetchAndRenderAISummary(data) {
    const { location, weather } = data;
    const locationName = `${location.name}${location.admin ? ', ' + location.admin : ''}`;

    // Build daily forecast array for the AI prompt
    const dailyForecast = weather.daily.time.map((date, i) => ({
      date,
      tempMax: weather.daily.temperature_2m_max[i],
      tempMin: weather.daily.temperature_2m_min[i],
      weatherCode: weather.daily.weather_code[i],
      precipProbability: weather.daily.precipitation_probability_max[i],
      windSpeedMax: weather.daily.wind_speed_10m_max[i]
    }));

    try {
      const result = await API.fetchSummary(locationName, dailyForecast);
      widgetEls.ai.innerHTML = Widgets.aiBriefing(result.summary);
    } catch {
      widgetEls.ai.innerHTML = Widgets.aiBriefing('Unable to generate AI briefing.');
    }
  }

  // ── UI State Management ────────────────────────────────────────────────────

  function showDashboard(loc) {
    const name = `${loc.name}${loc.admin ? ', ' + loc.admin : ''}, ${loc.country}`;
    locationLabel.textContent = name;
    dashInput.value = '';

    searchScreen.classList.add('hidden');
    dashboard.classList.remove('hidden');
  }

  function showLoading(show) {
    if (show) {
      loading.classList.remove('hidden');
    } else {
      loading.classList.add('hidden');
    }
  }

  // ── Focus search input on load ─────────────────────────────────────────────
  searchInput.focus();

})();
