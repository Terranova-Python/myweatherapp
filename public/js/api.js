/**
 * api.js — API service layer
 * 
 * Handles all communication with the backend server.
 * Separates data fetching from UI rendering.
 */

const API = {
  /**
   * Fetch weather data for a given location string.
   * Returns { location, weather, airQuality }
   */
  async fetchWeather(location) {
    const res = await fetch(`/api/weather?location=${encodeURIComponent(location)}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(err.error || 'Failed to fetch weather data');
    }
    return res.json();
  },

  /**
   * Fetch AI-generated weather summary.
   * Sends daily forecast data to the server for AI processing.
   * Returns { summary: string }
   */
  async fetchSummary(locationName, dailyForecast) {
    const res = await fetch('/api/summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ location: locationName, dailyForecast })
    });
    if (!res.ok) {
      return { summary: 'AI briefing unavailable.' };
    }
    return res.json();
  }
};
