import type { WeatherCity, WeatherForecast, WeatherSettings } from '../models/today';

const MAX_BYTES = 256_000;
const object = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid weather response');
  return value as Record<string, unknown>;
};
const coordinate = (value: unknown, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= max;
const amount = (value: unknown, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max;

export function isCity(value: unknown): value is WeatherCity {
  try {
    const city = object(value);
    if (!Number.isSafeInteger(city.id) || typeof city.name !== 'string' || city.name.length > 200 ||
        !coordinate(city.latitude, 90) || !coordinate(city.longitude, 180) || typeof city.timezone !== 'string') return false;
    new Intl.DateTimeFormat('en', { timeZone: city.timezone }).format();
    return true;
  } catch { return false; }
}

export function parseWeatherSettings(value: unknown): WeatherSettings {
  try {
    const settings = object(value);
    return { enabled: settings.enabled === true, city: isCity(settings.city) ? settings.city : null };
  } catch { return { enabled: false, city: null }; }
}

export function cityDate(city: WeatherCity, now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: city.timezone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

async function request(url: string, signal: AbortSignal): Promise<unknown> {
  if (signal.aborted) throw new Error('Weather request cancelled');
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort);
  if (signal.aborted) controller.abort();
  const timeout = setTimeout(abort, 10_000);
  try {
    const response = await fetch(url, { signal: controller.signal, credentials: 'omit', redirect: 'error' });
    if (!response.ok || Number(response.headers.get('content-length')) > MAX_BYTES) throw new Error('Weather unavailable');
    const text = await response.text();
    if (text.length > MAX_BYTES) throw new Error('Weather response too large');
    return JSON.parse(text);
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
  }
}

export async function searchCities(query: string, signal: AbortSignal): Promise<WeatherCity[]> {
  const name = query.trim();
  if (name.length < 2 || name.length > 100) throw new Error('Invalid city');
  const data = object(await request(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=en&format=json`, signal
  ));
  if (data.results === undefined) return [];
  if (!Array.isArray(data.results)) throw new Error('Invalid city results');
  return data.results.slice(0, 5).flatMap((value) => {
    const city = object(value);
    const candidate = {
      id: city.id, name: [city.name, city.admin1, city.country].filter((v) => typeof v === 'string').join(', '),
      latitude: city.latitude, longitude: city.longitude, timezone: city.timezone,
    };
    return isCity(candidate) ? [candidate] : [];
  });
}

export function parseForecast(value: unknown, city: WeatherCity, now = new Date()): WeatherForecast {
  const data = object(value);
  const hourly = object(data.hourly);
  const date = cityDate(city, now);
  if (!Array.isArray(hourly.time) || !Array.isArray(hourly.temperature_2m) || !Array.isArray(hourly.weather_code) ||
      !Array.isArray(hourly.rain) || !Array.isArray(hourly.snowfall) || !Array.isArray(hourly.relative_humidity_2m)) {
    throw new Error('Invalid forecast');
  }
  const temperatures = hourly.temperature_2m;
  const codes = hourly.weather_code;
  const rains = hourly.rain;
  const snowfalls = hourly.snowfall;
  const humidities = hourly.relative_humidity_2m;
  const periods = [8, 12, 16].map((hour) => {
    const index = (hourly.time as unknown[]).indexOf(`${date}T${String(hour).padStart(2, '0')}:00`);
    const temperature: unknown = temperatures[index];
    const code: unknown = codes[index];
    const rain: unknown = rains[index];
    const snowfall: unknown = snowfalls[index];
    const humidity: unknown = humidities[index];
    if (index < 0 || typeof temperature !== 'number' || !Number.isFinite(temperature) ||
        temperature < -100 || temperature > 70 || typeof code !== 'number' || !Number.isInteger(code) || code < 0 || code > 99) {
      throw new Error('Incomplete forecast');
    }
    if (!amount(rain, 1000) || !amount(snowfall, 1000) || !amount(humidity, 100)) {
      throw new Error('Incomplete forecast');
    }
    return { hour, temperature, code, rain, snowfall, humidity };
  });
  return { cityId: city.id, date, fetchedAt: now.toISOString(), periods };
}

export async function fetchWeather(settings: WeatherSettings, signal: AbortSignal): Promise<WeatherForecast> {
  if (!settings.enabled || !settings.city) throw new Error('Weather not enabled');
  const city = settings.city;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.latitude}&longitude=${city.longitude}` +
    `&hourly=temperature_2m,weather_code,rain,snowfall,relative_humidity_2m&temperature_unit=celsius&precipitation_unit=mm&timezone=${encodeURIComponent(city.timezone)}&forecast_days=1`;
  return parseForecast(await request(url, signal), city);
}

export function isForecast(value: unknown): value is WeatherForecast {
  try {
    const forecast = object(value);
    return Number.isSafeInteger(forecast.cityId) && typeof forecast.date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(forecast.date) && typeof forecast.fetchedAt === 'string' &&
      Number.isFinite(Date.parse(forecast.fetchedAt)) && Array.isArray(forecast.periods) &&
      forecast.periods.length === 3 && forecast.periods.every((p, i) => {
        const period = object(p);
        return period.hour === [8, 12, 16][i] && coordinate(period.temperature, 100) &&
          typeof period.code === 'number' && Number.isInteger(period.code) && period.code >= 0 && period.code <= 99 &&
          (period.rain === undefined || amount(period.rain, 1000)) &&
          (period.snowfall === undefined || amount(period.snowfall, 1000)) &&
          (period.humidity === undefined || amount(period.humidity, 100));
      });
  } catch { return false; }
}

export function weatherKind(code: number): 'clear' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm' {
  if (code === 0) return 'clear';
  if (code <= 3) return 'cloud';
  if (code <= 48) return 'fog';
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  return 'rain';
}
