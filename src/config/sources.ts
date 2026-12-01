import type { NewsSource } from '../models/news';

export const SOURCES: NewsSource[] = [
  {
    id: 'globalvoices', name: 'Global Voices', country: 'International',
    feedUrl: 'https://globalvoices.org/feed/', articleHosts: ['globalvoices.org'],
  },
  {
    id: 'standard', name: 'Der Standard', country: 'Austria',
    feedUrl: 'https://www.derstandard.at/rss', articleHosts: ['derstandard.at'],
  },
  {
    id: 'kleine', name: 'Kleine Zeitung', country: 'Austria',
    feedUrl: 'https://www.kleinezeitung.at/rss/news', articleHosts: ['kleinezeitung.at'],
  },
  {
    id: 'presse', name: 'Die Presse', country: 'Austria',
    feedUrl: 'https://www.diepresse.com/rss', articleHosts: ['diepresse.com'],
  },
  {
    id: 'profil', name: 'Profil', country: 'Austria',
    feedUrl: 'https://www.profil.at/xml/rss', articleHosts: ['profil.at'],
  },
  {
    id: 'spiegel', name: 'Der Spiegel', country: 'Germany',
    feedUrl: 'https://www.spiegel.de/schlagzeilen/tops/index.rss', articleHosts: ['spiegel.de'],
  },
  {
    id: 'zeit', name: 'Die Zeit', country: 'Germany',
    feedUrl: 'https://newsfeed.zeit.de/index', articleHosts: ['zeit.de'],
  },
  {
    id: 'faz', name: 'Frankfurter Allgemeine Zeitung', country: 'Germany',
    feedUrl: 'https://www.faz.net/rss/aktuell/', articleHosts: ['faz.net'],
  },
  {
    id: 'welt', name: 'Die Welt', country: 'Germany',
    feedUrl: 'https://www.welt.de/feeds/latest.rss', articleHosts: ['welt.de'],
  },
  {
    id: 'tagesschau', name: 'Tagesschau', country: 'Germany',
    feedUrl: 'https://www.tagesschau.de/infoservices/alle-meldungen-100~rss2.xml',
    articleHosts: ['tagesschau.de'],
  },
  {
    id: 'bbc', name: 'BBC News', country: 'UK',
    feedUrl: 'https://feeds.bbci.co.uk/news/rss.xml', articleHosts: ['bbc.co.uk', 'bbc.com'],
  },
  {
    id: 'guardian', name: 'The Guardian', country: 'UK',
    feedUrl: 'https://www.theguardian.com/uk/rss', articleHosts: ['theguardian.com'],
  },
  {
    id: 'independent', name: 'The Independent', country: 'UK',
    feedUrl: 'https://www.independent.co.uk/news/rss', articleHosts: ['independent.co.uk'],
  },
  {
    id: 'ft', name: 'Financial Times', country: 'UK',
    feedUrl: 'https://www.ft.com/rss/home/international', articleHosts: ['ft.com'],
  },
  {
    id: 'sky', name: 'Sky News', country: 'UK',
    feedUrl: 'https://feeds.skynews.com/feeds/rss/home.xml', articleHosts: ['news.sky.com'],
  },
  {
    id: 'nyt', name: 'The New York Times · World', country: 'US',
    feedUrl: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml',
    articleHosts: ['nytimes.com'],
  },
  {
    id: 'npr', name: 'NPR', country: 'US',
    feedUrl: 'https://feeds.npr.org/1001/rss.xml', articleHosts: ['npr.org'],
  },
  {
    id: 'wsj', name: 'The Wall Street Journal · World', country: 'US',
    feedUrl: 'https://feeds.a.dj.com/rss/RSSWorldNews.xml', articleHosts: ['wsj.com'],
  },
  {
    id: 'nbc', name: 'NBC News', country: 'US',
    feedUrl: 'https://feeds.nbcnews.com/nbcnews/public/news', articleHosts: ['nbcnews.com'],
  },
  {
    id: 'telex', name: 'Telex', country: 'Hungary',
    feedUrl: 'https://telex.hu/rss', articleHosts: ['telex.hu'],
  },
  {
    id: 'hvg', name: 'HVG', country: 'Hungary',
    feedUrl: 'https://hvg.hu/rss', articleHosts: ['hvg.hu'],
  },
  {
    id: '24hu', name: '24.hu', country: 'Hungary',
    feedUrl: 'https://24.hu/feed', articleHosts: ['24.hu'],
  },
  {
    id: 'indexhu', name: 'Index', country: 'Hungary',
    feedUrl: 'https://index.hu/24ora/rss', articleHosts: ['index.hu'],
  },
  {
    id: '444hu', name: '444', country: 'Hungary',
    feedUrl: 'https://444.hu/feed', articleHosts: ['444.hu'],
  },
  {
    id: 'nepszava', name: 'Népszava', country: 'Hungary',
    feedUrl: 'https://nepszava.hu/rss', articleHosts: ['nepszava.hu'],
  },
  {
    id: 'portfolio', name: 'Portfolio', country: 'Hungary',
    feedUrl: 'https://www.portfolio.hu/rss/all.xml', articleHosts: ['portfolio.hu'],
  },
];
