import { useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { Button, Card, List, Switch, Text, TextInput } from 'react-native-paper';
import { useToday } from '../data/today-context';
import { useLanguage } from '../localization/language-context';
import { LOCALES } from '../localization/translations';
import type { WeatherCity, WeatherSettings } from '../models/today';
import { searchCities, weatherKind } from '../services/weather';
import { Details } from './details';

export function WeatherSettingsPanel() {
  const { t } = useLanguage();
  const { weather, changeWeather, ready, storageError } = useToday();
  const [query, setQuery] = useState('');
  const [cities, setCities] = useState<WeatherCity[]>([]);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<'weatherError' | 'weatherSaveError' | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  async function save(next: WeatherSettings) {
    setSaving(true);
    setError(null);
    request.current?.abort();
    setBusy(false);
    try {
      await changeWeather(next);
      setCities([]);
      setSearched(false);
    } catch { setError('weatherSaveError'); }
    finally { setSaving(false); }
  }
  async function search() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError(null);
    setCities([]);
    setSearched(false);
    try {
      const results = await searchCities(query, controller.signal);
      if (!controller.signal.aborted) {
        setCities(results);
        setSearched(true);
      }
    } catch { if (!controller.signal.aborted) setError('weatherError'); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }

  return <View style={{ gap: 12 }}>
    <Text variant="titleLarge">{t('weatherTitle')}</Text>
    {storageError ? <Text accessibilityRole="alert">{t('todayStorageError')}</Text> : null}
    <Text variant="bodySmall">{t('weatherConsentShort')}</Text>
    <Details>
      <Text>{t('weatherPrivacy')}</Text>
      <Button onPress={() => void Linking.openURL('https://open-meteo.com/en/terms')}>{t('weatherTerms')}</Button>
    </Details>
    <List.Item title={t('weatherConsent')} titleNumberOfLines={2}
      right={() => <Switch value={weather.enabled} disabled={!ready || saving}
        accessibilityLabel={t('weatherConsent')} onValueChange={(enabled) => void save({ ...weather, enabled })} />} />
    {weather.enabled ? <>
      {weather.city ? <Text>{t('weatherSelected', { city: weather.city.name })}</Text> : null}
      <TextInput label={t('weatherCity')} value={query} maxLength={100} disabled={saving}
        onChangeText={(value) => {
          request.current?.abort();
          setBusy(false);
          setQuery(value);
          setCities([]);
          setSearched(false);
        }} />
      <Button mode="outlined" loading={busy} disabled={busy || saving || query.trim().length < 2}
        onPress={() => void search()}>{t('weatherSearch')}</Button>
      {cities.map((city) => <Button key={city.id} disabled={saving} onPress={() => void save({ enabled: true, city })}
        accessibilityLabel={t('weatherChoose', { city: city.name })}>{city.name}</Button>)}
      {searched && !cities.length ? <Text>{t('weatherNoCities')}</Text> : null}
      <Button onPress={() => void Linking.openURL('https://www.geonames.org/')}>{t('weatherLocations')}</Button>
    </> : null}
    {error ? <Text accessibilityRole="alert">{t(error)}</Text> : null}
    {error === 'weatherSaveError' ? <Button disabled={saving} onPress={() => void save(weather)}>
      {t('weatherRetrySave')}
    </Button> : null}
  </View>;
}

export function WeatherWidget() {
  const { weather, forecast, weatherError, weatherBusy, refreshWeather } = useToday();
  const { t, language } = useLanguage();
  if (!weather.enabled) return null;
  return <Card mode="outlined" style={{ marginBottom: 24 }}>
    <Card.Content style={{ gap: 10 }}>
      <Text variant="titleMedium">{weather.city?.name ?? t('weatherTitle')}</Text>
      {!weather.city ? <Text>{t('weatherSetup')}</Text> : <>
        {forecast ? <>
          <Text variant="labelMedium">{forecast.date}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
            {forecast.periods.map((period, i) => <View key={period.hour} style={{ gap: 4 }}>
              <Text variant="labelLarge">{t((['morning', 'midday', 'afternoon'] as const)[i])}</Text>
              <Text variant="headlineSmall">{Math.round(period.temperature)}°C</Text>
              <Text>{t(weatherKind(period.code))}</Text>
              <Text variant="labelSmall">{String(period.hour).padStart(2, '0')}:00</Text>
            </View>)}
          </View>
          <Text variant="bodySmall">{t('weatherUpdated', {
            time: new Date(forecast.fetchedAt).toLocaleString(LOCALES[language], { timeZone: weather.city.timezone }),
          })}</Text>
        </> : <Text>{t('weatherEmpty')}</Text>}
        {weatherError ? <Text accessibilityRole="alert">{t(forecast ? 'weatherStale' : 'weatherError')}</Text> : null}
        <Button loading={weatherBusy} disabled={weatherBusy} onPress={refreshWeather}>{t('weatherRefresh')}</Button>
      </>}
      <Button onPress={() => void Linking.openURL('https://open-meteo.com/')}>{t('weatherAttribution')}</Button>
    </Card.Content>
  </Card>;
}
