import React, { isValidElement, type ReactElement } from 'react';
import { Button, IconButton } from 'react-native-paper';
import { WeatherWidget } from '../src/components/weather';
import { useToday } from '../src/data/today-context';
import { translate, type TranslationKey } from '../src/localization/translations';

jest.mock('../src/data/today-context', () => ({ useToday: jest.fn() }));
jest.mock('../src/localization/language-context', () => {
  const { translate } = jest.requireActual<typeof import('../src/localization/translations')>('../src/localization/translations');
  return { useLanguage: () => ({ language: 'en', t: (key: TranslationKey) => translate('en', key) }) };
});

type Element = ReactElement<Record<string, unknown>>;
function elements(node: React.ReactNode): Element[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement<Record<string, unknown>>(node)) return [];
  return [node, ...elements(node.props.children as React.ReactNode)];
}
const refresh = jest.fn();
const state = {
  weather: { enabled: true, city: { name: 'Vienna', timezone: 'Europe/Vienna' } },
  forecast: {
    periods: [
      { hour: 8, temperature: 2, code: 61, rain: 1.5, snowfall: 0, humidity: 70 },
      { hour: 12, temperature: -2, code: 85, rain: 0, snowfall: 0.4, humidity: 80 },
      { hour: 16, temperature: 0, code: 0 },
    ],
  },
  weatherError: false, weatherBusy: false, refreshWeather: refresh,
};
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useToday).mockReturnValue(state as unknown as ReturnType<typeof useToday>);
});

test('uses one accessible circular refresh action, with no full-size buttons or attribution on the widget', () => {
  const all = elements(WeatherWidget());
  expect(all.some((e) => e.type === Button)).toBe(false);
  const action = all.find((e) => e.type === IconButton)!;
  expect(action.props.icon).toBe('refresh');
  expect(action.props.mode).toBe('contained-tonal');
  expect(action.props.accessibilityLabel).toBe('Refresh weather');
  (action.props.onPress as () => void)();
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(all.some((e) => String(e.props.children).includes('Open-Meteo'))).toBe(false);
});

test('shows rain, snow and humidity with explicit units, and does not invent values for legacy caches', () => {
  const labels = elements(WeatherWidget()).map((e) => e.props.accessibilityLabel);
  expect(labels).toEqual(expect.arrayContaining(['Rain: 1.5 mm', 'Snow: 0.4 cm', 'Humidity: 70%', 'Humidity: —%', 'Clear, 0°C']));
  expect(labels).not.toContain('Snow: 0 cm');
});

test('keeps cached forecasts visible during a failed refresh and disables refresh while busy', () => {
  jest.mocked(useToday).mockReturnValue({ ...state, weatherBusy: true, weatherError: true } as unknown as ReturnType<typeof useToday>);
  const all = elements(WeatherWidget());
  expect(all.find((e) => e.type === IconButton)?.props).toMatchObject({ loading: true, disabled: true });
  expect(all.some((e) => e.props.accessibilityRole === 'alert' && e.props.children === translate('en', 'weatherStale'))).toBe(true);
  expect(all.some((e) => e.props.accessibilityLabel === 'Rain: 1.5 mm')).toBe(true);
});

test('weather stays hidden without consent and refresh is disabled until a city is selected', () => {
  jest.mocked(useToday).mockReturnValue({ ...state, weather: { enabled: false, city: null } } as unknown as ReturnType<typeof useToday>);
  expect(WeatherWidget()).toBeNull();
  jest.mocked(useToday).mockReturnValue({ ...state, weather: { enabled: true, city: null } } as unknown as ReturnType<typeof useToday>);
  expect(elements(WeatherWidget()).find((e) => e.type === IconButton)?.props.disabled).toBe(true);
});
