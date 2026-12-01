import { cityDate, fetchWeather, isForecast, parseForecast, parseWeatherSettings, searchCities, weatherKind } from '../src/services/weather';
import type { WeatherCity } from '../src/models/today';

const city: WeatherCity = { id: 1, name: 'Vienna', latitude: 48.2, longitude: 16.3, timezone: 'Europe/Vienna' };
const now = new Date('2026-11-30T10:00:00Z');
const data = {
  hourly: {
    time: ['2026-11-30T08:00', '2026-11-30T12:00', '2026-11-30T16:00'],
    temperature_2m: [2.5, 7, 4], weather_code: [0, 3, 61],
    rain: [0, 0.4, 2], snowfall: [0, 0, 0.5], relative_humidity_2m: [60, 70, 80],
  },
};
const originalFetch = globalThis.fetch;
beforeEach(() => {
  globalThis.fetch = jest.fn().mockResolvedValue({
    ok: true, headers: { get: () => null }, text: async () => JSON.stringify(data),
  });
});
afterEach(() => { globalThis.fetch = originalFetch; });

test('weather is opt-in and no fetch is made without both consent and a city', async () => {
  expect(parseWeatherSettings(null)).toEqual({ enabled: false, city: null });
  expect(parseWeatherSettings({ enabled: 'yes', city }).enabled).toBe(false);
  await expect(fetchWeather({ enabled: false, city }, new AbortController().signal)).rejects.toThrow();
  await expect(fetchWeather({ enabled: true, city: null }, new AbortController().signal)).rejects.toThrow();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});
test('validates coordinates and timezones before using stored locations', () => {
  expect(parseWeatherSettings({ enabled: true, city: { ...city, latitude: 999 } }).city).toBeNull();
  expect(parseWeatherSettings({ city: { ...city, timezone: 'broken' } }).city).toBeNull();
});
test('chooses three forecast snapshots in city local time, not device local time', () => {
  const result = parseForecast(data, city, now);
  expect(result.periods.map((p) => p.hour)).toEqual([8, 12, 16]);
  expect(result.periods.map((p) => p.temperature)).toEqual([2.5, 7, 4]);
  expect(result.periods.map((p) => [p.rain, p.snowfall, p.humidity])).toEqual([[0, 0, 60], [0.4, 0, 70], [2, 0.5, 80]]);
  expect(isForecast(result)).toBe(true);
  expect(cityDate(city, new Date('2026-11-30T23:30:00Z'))).toBe('2026-12-01');
});
test('rejects malformed, missing, null or extreme weather data', () => {
  expect(() => parseForecast({}, city, now)).toThrow();
  expect(() => parseForecast({ hourly: { ...data.hourly, temperature_2m: [null, 7, 4] } }, city, now)).toThrow();
  expect(() => parseForecast({ hourly: { ...data.hourly, weather_code: [0, -1, 61] } }, city, now)).toThrow();
  expect(isForecast({ cityId: 1, periods: [] })).toBe(false);
});
test('geocoding is explicit, encoded, bounded and does not use device location', async () => {
  (globalThis.fetch as jest.Mock).mockResolvedValue({
    ok: true, headers: { get: () => null }, text: async () => JSON.stringify({ results: [{ ...city, country: 'Austria' }] }),
  });
  expect(await searchCities('Wien & Umgebung', new AbortController().signal)).toHaveLength(1);
  expect((globalThis.fetch as jest.Mock).mock.calls[0][0]).toContain('name=Wien%20%26%20Umgebung');
  expect((globalThis.fetch as jest.Mock).mock.calls[0][1].credentials).toBe('omit');
});
test('rejects failed and oversized responses', async () => {
  (globalThis.fetch as jest.Mock).mockResolvedValue({ ok: false });
  await expect(searchCities('Vienna', new AbortController().signal)).rejects.toThrow();
  (globalThis.fetch as jest.Mock).mockResolvedValue({
    ok: true, headers: { get: () => '999999' }, text: jest.fn(),
  });
  await expect(searchCities('Vienna', new AbortController().signal)).rejects.toThrow();
});
test('categorizes snow showers separately from rain and storms', () => {
  expect(weatherKind(85)).toBe('snow');
  expect(weatherKind(95)).toBe('storm');
  expect(weatherKind(61)).toBe('rain');
});

test('city selection requests only the configured forecast endpoint with explicit timezone and units', async () => {
  jest.useFakeTimers().setSystemTime(now);
  try {
    const result = await fetchWeather({ enabled: true, city }, new AbortController().signal);
    expect(result.date).toBe('2026-11-30');
    const url = (globalThis.fetch as jest.Mock).mock.calls[0][0];
    expect(url).toMatch(/^https:\/\/api.open-meteo.com\/v1\/forecast\?/);
    expect(url).toContain('latitude=48.2&longitude=16.3');
    expect(url).toContain('timezone=Europe%2FVienna');
    expect(url).toContain('temperature_unit=celsius');
    expect(url).toContain('rain,snowfall,relative_humidity_2m');
    expect(url).toContain('precipitation_unit=mm');
  } finally { jest.useRealTimers(); }
});

test.each(['rain', 'snowfall', 'relative_humidity_2m'])('rejects missing or invalid %s measurements', (field) => {
  for (const values of [undefined, [null, 0, 0], [-1, 0, 0], [Infinity, 0, 0], [1001, 0, 0]]) {
    expect(() => parseForecast({ hourly: { ...data.hourly, [field]: values } }, city, now)).toThrow();
  }
});

test('keeps legacy offline forecasts readable without inventing new measurements', () => {
  const forecast = parseForecast(data, city, now);
  const legacy = { ...forecast, periods: forecast.periods.map(({ hour, temperature, code }) => ({ hour, temperature, code })) };
  expect(isForecast(legacy)).toBe(true);
  expect(isForecast({ ...forecast, periods: forecast.periods.map((p) => ({ ...p, humidity: 101 })) })).toBe(false);
  expect(isForecast({ ...forecast, periods: forecast.periods.map((p) => ({ ...p, rain: null })) })).toBe(false);
  expect(isForecast({ ...forecast, periods: forecast.periods.map((p) => ({ ...p, snowfall: -1 })) })).toBe(false);
});

test('cancels an in-flight request and clears its timeout when consent is withdrawn', async () => {
  jest.useFakeTimers();
  try {
    (globalThis.fetch as jest.Mock).mockImplementation((_url, options) => new Promise((_resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(new Error('aborted')));
    }));
    const controller = new AbortController();
    const pending = searchCities('Vienna', controller.signal);
    const rejected = expect(pending).rejects.toThrow('aborted');
    controller.abort();
    await rejected;
    expect(jest.getTimerCount()).toBe(0);
  } finally { jest.useRealTimers(); }
});

test('already-cancelled and timed-out requests cannot keep contacting the provider', async () => {
  const controller = new AbortController();
  controller.abort();
  await expect(searchCities('Vienna', controller.signal)).rejects.toThrow('cancelled');
  expect(globalThis.fetch).not.toHaveBeenCalled();
  jest.useFakeTimers();
  try {
    (globalThis.fetch as jest.Mock).mockImplementation((_url, options) => new Promise((_resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(new Error('timed out')));
    }));
    const pending = searchCities('Vienna', new AbortController().signal);
    const rejected = expect(pending).rejects.toThrow('timed out');
    jest.advanceTimersByTime(10_000);
    await rejected;
    expect(jest.getTimerCount()).toBe(0);
  } finally { jest.useRealTimers(); }
});
