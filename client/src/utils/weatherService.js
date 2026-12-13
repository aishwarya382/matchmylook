/**
 * Fetches current temperature from Open-Meteo (free, no API key required)
 * and returns a weather-aware outfit tag.
 */
export const fetchWeatherTag = async (lat = 13.0827, lon = 80.2707) => {
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const temp = data?.current_weather?.temperature;
    if (typeof temp !== 'number') return null;

    if (temp >= 30) return `Perfect for today's ${Math.round(temp)}°C warm weather`;
    if (temp <= 20) return `Great for today's ${Math.round(temp)}°C cool breeze`;
    return `Perfect for today's ${Math.round(temp)}°C weather`;
  } catch {
    return null;
  }
};
