import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { deleteStory, getPreference, getStories, savePreference, saveStory } from '../database/today';
import type { FollowedStory, WeatherForecast, WeatherSettings } from '../models/today';
import { cityDate, fetchWeather, isForecast, parseWeatherSettings } from '../services/weather';
import { subscribeLocalReload } from './local-events';

interface TodayState {
  ready: boolean;
  storageError: boolean;
  stories: FollowedStory[];
  addStory: (story: FollowedStory) => Promise<void>;
  removeStory: (id: string) => Promise<void>;
  weather: WeatherSettings;
  changeWeather: (settings: WeatherSettings) => Promise<void>;
  forecast: WeatherForecast | null;
  weatherError: boolean;
  weatherBusy: boolean;
  refreshWeather: () => void;
}

const TodayContext = createContext<TodayState | null>(null);

export function TodayProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [stories, setStories] = useState<FollowedStory[]>([]);
  const [weather, setWeather] = useState<WeatherSettings>({ enabled: false, city: null });
  const [forecast, setForecast] = useState<WeatherForecast | null>(null);
  const [weatherError, setWeatherError] = useState(false);
  const [weatherBusy, setWeatherBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const request = useRef<AbortController | null>(null);
  const changing = useRef(false);
  const lastAttempt = useRef<{ key: string; time: number } | null>(null);
  useEffect(() => subscribeLocalReload(() => {
    void Promise.all([getPreference('weather'), getStories()]).then(([saved, followed]) => {
      setStories(followed);
      const next = parseWeatherSettings(saved);
      setWeather((previous) => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    }).catch(() => setStorageError(true));
  }), []);

  useEffect(() => {
    let active = true;
    Promise.all([
      getPreference('weather'), getStories(),
      // A damaged forecast must not prevent disabling weather or accessing follows.
      getPreference('weather-cache').catch(() => null),
    ]).then(([saved, followed, cached]) => {
      if (!active) return;
      const settings = parseWeatherSettings(saved);
      setWeather(settings);
      setStories(followed);
      if (isForecast(cached)) {
        setForecast(cached);
        const fetched = Date.parse(cached.fetchedAt);
        if (cached.periods.every((p) => p.rain !== undefined && p.snowfall !== undefined && p.humidity !== undefined) &&
            settings.city?.id === cached.cityId && cached.date === cityDate(settings.city) &&
            fetched <= Date.now() && Date.now() - fetched < 60 * 60 * 1000) {
          lastAttempt.current = { key: `${cached.cityId}:${cached.date}`, time: fetched };
        }
      }
      setReady(true);
    }).catch(() => { if (active) setStorageError(true); });
    return () => { active = false; request.current?.abort(); };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setTick((value) => value + 1);
      else if (request.current) {
        request.current.abort();
        lastAttempt.current = null;
        setWeatherBusy(false);
      }
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') setTick((value) => value + 1);
    }, 60 * 1000);
    return () => { subscription.remove(); clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!ready || !weather.enabled || !weather.city ||
        AppState.currentState === 'background' || AppState.currentState === 'inactive') return;
    const key = `${weather.city.id}:${cityDate(weather.city)}`;
    if (lastAttempt.current?.key === key && Date.now() - lastAttempt.current.time < 60 * 60 * 1000) return;
    const controller = new AbortController();
    request.current = controller;
    let active = true;
    Promise.resolve().then(() => {
      if (!active || controller.signal.aborted) return null;
      lastAttempt.current = { key, time: Date.now() };
      setWeatherBusy(true);
      setWeatherError(false);
      return fetchWeather(weather, controller.signal);
    }).then(async (next) => {
      if (!next) return;
      if (!active || controller.signal.aborted) return;
      setForecast(next);
      try { await savePreference('weather-cache', next); }
      catch { if (active) setStorageError(true); }
    }).catch(() => {
      if (active && !controller.signal.aborted) setWeatherError(true);
    }).finally(() => {
      if (request.current === controller) request.current = null;
      if (active) setWeatherBusy(false);
    });
    return () => { active = false; controller.abort(); };
  }, [ready, weather, tick]);

  async function changeWeather(next: WeatherSettings) {
    if (!ready || changing.current) throw new Error('Preferences unavailable');
    changing.current = true;
    // Abort immediately, before the persistence write, on disable or city change.
    request.current?.abort();
    lastAttempt.current = null;
    setWeatherBusy(false);
    // Revoking consent takes effect even if persistence is temporarily broken.
    if (!next.enabled) setWeather(next);
    try {
      await savePreference('weather', next);
      setWeather(next);
      setWeatherError(false);
    } finally { changing.current = false; }
  }

  async function addStory(story: FollowedStory) {
    if (!ready) throw new Error('Preferences unavailable');
    await saveStory(story);
    setStories((previous) => previous.some((item) => item.id === story.id)
      ? previous.map((item) => item.id === story.id ? story : item) : [...previous, story]);
  }
  async function removeStory(id: string) {
    await deleteStory(id);
    setStories((previous) => previous.filter((story) => story.id !== id));
  }

  const visibleForecast = weather.enabled && weather.city && forecast?.cityId === weather.city.id &&
    forecast.date === cityDate(weather.city) ? forecast : null;
  return <TodayContext.Provider value={{
    ready, storageError, stories, addStory, removeStory, weather, changeWeather,
    forecast: visibleForecast, weatherError, weatherBusy, refreshWeather: () => {
      lastAttempt.current = null;
      setTick((value) => value + 1);
    },
  }}>{children}</TodayContext.Provider>;
}

export function useToday(): TodayState {
  const value = useContext(TodayContext);
  if (!value) throw new Error('TodayProvider is missing');
  return value;
}
