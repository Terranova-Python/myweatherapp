# Weather Dashboard

A minimalist weather dashboard web app with AI-powered weather briefings.

## Features

- **Clean search interface** — centered search bar that transitions to a dashboard
- **12 weather widgets** — current conditions, hourly/7-day forecast, wind, air quality, UV index, sunrise/sunset, precipitation, pressure, visibility, humidity
- **AI Weather Briefing** — GPT-powered plain-language weather summary
- **Dark minimal UI** — terminal/monitoring dashboard aesthetic
- **Responsive grid** — works on desktop, tablet, and mobile
- **No API key needed for weather** — uses Open-Meteo (free, no signup)

## Quick Start

```bash
npm install
npm start
```

Open [http://localhost:3001](http://localhost:3001) in your browser.

## Configuration

Edit `config.json`:

```json
{
  "openai_api_key": "YOUR_OPENAI_API_KEY_HERE",
  "port": 3001
}
```

- **openai_api_key** — Required only for the AI Weather Briefing widget. Without it, the app works fine but shows a placeholder message.
- **port** — Server port (default: 3001)

## APIs Used

| API | Purpose | Key Required |
|-----|---------|-------------|
| [Open-Meteo](https://open-meteo.com/) | Weather data, forecasts | No |
| [Open-Meteo Air Quality](https://open-meteo.com/en/docs/air-quality-api) | AQI, PM2.5, PM10 | No |
| [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) | City → coordinates | No |
| [OpenAI](https://platform.openai.com/) | AI weather summary | Yes (optional) |

## Project Structure

```
new-weather-app/
  config.json          # API keys and port config
  package.json         # Dependencies
  server.js            # Express server, API routes
  prompts/
    weather-summary.js # AI prompt templates
  public/
    index.html         # Single page app
    css/
      styles.css       # All styles (dark theme)
    js/
      api.js           # API service layer
      widgets.js       # Widget rendering components
      app.js           # Main app controller
```

## AI Prompt

The AI Weather Briefing uses this approach:

1. Daily forecast data (7 days) is formatted into readable text
2. Sent to GPT-4o-mini with a system prompt requesting a 2-3 sentence summary
3. The AI highlights temperature ranges, best outdoor day, and anything to prepare for

Example output:
> "Expect cool temperatures this week ranging from 42°F to 58°F. Wednesday looks like your best bet for outdoor plans with clear skies and mild winds. Keep an umbrella handy for Friday — moderate rain is likely in the afternoon."

## Tech Stack

- **Backend:** Node.js + Express
- **Frontend:** Vanilla HTML/CSS/JS
- **Weather:** Open-Meteo API (free)
- **AI:** OpenAI GPT-4o-mini
