import { useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { Button, Card, Icon, IconButton, List, Switch, Text, TextInput } from 'react-native-paper';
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
      <Button onPress={() => void Linking.openURL('https://open-meteo.com/')}>{t('weatherAttribution')}</Button>
      <Button onPress={() => void Linking.openURL('https://creativecommons.org/licenses/by/4.0/')}>CC BY 4.0 ↗</Button>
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
  const number = (value: number | undefined) => value === undefined ? '—' :
    value.toLocaleString(LOCALES[language], { maximumFractionDigits: 1 });
  return <Card mode="outlined" style={{ marginBottom: 16 }}>
    <Card.Content style={{ gap: 4, paddingVertical: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="titleSmall" numberOfLines={1} style={{ flex: 1 }}>{weather.city?.name ?? t('weatherTitle')}</Text>
        <IconButton icon="refresh" size={20} mode="contained-tonal"
          accessibilityLabel={t('weatherRefresh')} loading={weatherBusy}
          disabled={!weather.city || weatherBusy} onPress={refreshWeather} style={{ margin: 0 }} />
      </View>
      {!weather.city ? <Text>{t('weatherSetup')}</Text> : <>
        {forecast ? <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {forecast.periods.map((period) => <View key={period.hour} style={{ flexGrow: 1, minWidth: 76, gap: 2 }}>
              <Text variant="labelSmall">{String(period.hour).padStart(2, '0')}:00</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                accessible accessibilityLabel={`${t(weatherKind(period.code))}, ${Math.round(period.temperature)}°C`}>
                <Icon size={18} source={{
                  clear: 'weather-sunny', cloud: 'weather-cloudy', fog: 'weather-fog',
                  rain: 'weather-rainy', snow: 'weather-snowy', storm: 'weather-lightning-rainy',
                }[weatherKind(period.code)]} />
                <Text variant="titleLarge">{Math.round(period.temperature)}°C</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                accessible accessibilityLabel={`${t('rain')}: ${number(period.rain)} mm`}>
                <Icon source="weather-rainy" size={14} />
                <Text variant="bodySmall">{number(period.rain)} mm</Text>
              </View>
              {(period.snowfall !== undefined && period.snowfall > 0) || weatherKind(period.code) === 'snow' ?
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                  accessible accessibilityLabel={`${t('snow')}: ${number(period.snowfall)} cm`}>
                  <Icon source="weather-snowy" size={14} />
                  <Text variant="bodySmall">{number(period.snowfall)} cm</Text>
                </View> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                accessible accessibilityLabel={`${t('humidity')}: ${number(period.humidity)}%`}>
                <Icon source="water-percent" size={14} />
                <Text variant="bodySmall">{number(period.humidity)}%</Text>
              </View>
            </View>)}
          </View>
        </> : <Text>{t('weatherEmpty')}</Text>}
        {weatherError ? <Text accessibilityRole="alert">{t(forecast ? 'weatherStale' : 'weatherError')}</Text> : null}
      </>}
    </Card.Content>
  </Card>;
}
