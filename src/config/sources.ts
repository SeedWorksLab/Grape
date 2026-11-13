import type { NewsSource } from '../models/news';

export const SOURCES: NewsSource[] = [
  {
    id: 'standard', name: 'Der Standard',
    feedUrl: 'https://www.derstandard.at/rss', articleHosts: ['derstandard.at'],
  },
  {
    id: 'kleine', name: 'Kleine Zeitung',
    feedUrl: 'https://www.kleinezeitung.at/rss/news', articleHosts: ['kleinezeitung.at'],
  },
  {
    id: 'bbc', name: 'BBC News',
    feedUrl: 'https://feeds.bbci.co.uk/news/rss.xml', articleHosts: ['bbc.co.uk', 'bbc.com'],
  },
  {
    id: 'nyt', name: 'The New York Times · World',
    feedUrl: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml',
    articleHosts: ['nytimes.com'],
  },
];
