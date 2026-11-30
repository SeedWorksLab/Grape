export interface FollowedStory {
  id: string;
  name: string;
  query: string;
  aliases: string[];
  exclusions: string[];
  createdAt: string;
}

export interface WeatherCity {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface WeatherSettings {
  enabled: boolean;
  city: WeatherCity | null;
}

export interface WeatherForecast {
  cityId: number;
  date: string;
  fetchedAt: string;
  periods: { hour: number; temperature: number; code: number }[];
}
