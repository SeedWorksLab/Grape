import { addCustomSource, deleteCustomSource, getCustomSources } from '../src/database/news';
import { MIGRATIONS } from '../src/database/migrations';
import { createCustomSource } from '../src/services/source-validation';

const mockRunAsync = jest.fn().mockResolvedValue(undefined);
const mockGetAllAsync = jest.fn();
const mockTransaction = jest.fn(async (callback: (tx: { runAsync: typeof mockRunAsync }) => Promise<void>) =>
  callback({ runAsync: mockRunAsync })
);
jest.mock('../src/database/database', () => ({
  getDatabase: jest.fn(async () => ({ getAllAsync: mockGetAllAsync, withExclusiveTransactionAsync: mockTransaction })),
}));

beforeEach(() => {
  mockRunAsync.mockClear();
  mockGetAllAsync.mockClear();
  mockTransaction.mockClear();
});

test('new sources and initial opt-in are inserted together', async () => {
  const source = createCustomSource('Publisher', 'https://publisher.example/rss', '');
  await addCustomSource(source);
  expect(mockTransaction).toHaveBeenCalledTimes(1);
  expect(mockRunAsync).toHaveBeenCalledTimes(2);
  expect(mockRunAsync.mock.calls[0][0]).toContain('INSERT INTO custom_sources');
  expect(mockRunAsync.mock.calls[1][0]).toContain('INSERT INTO source_preferences');
});

test('removing a feed keeps articles, decisions and queue untouched', async () => {
  await deleteCustomSource('custom:1');
  expect(mockTransaction).toHaveBeenCalledTimes(1);
  expect(mockRunAsync.mock.calls.map((call) => call[0])).toEqual([
    'DELETE FROM custom_sources WHERE id = ?',
    'DELETE FROM source_preferences WHERE source_id = ?',
  ]);
  expect(MIGRATIONS.map((migration) => migration.id)).toEqual([1, 2, 3, 4, 5, 6]);
});

test('loads stored publisher domains for feed article filtering', async () => {
  mockGetAllAsync.mockResolvedValue([{
    id: 'custom:1', name: 'Publisher', feed_url: 'https://feeds.publisher.example/rss',
    article_host: 'publisher.example',
  }]);
  expect(await getCustomSources()).toEqual([{
    id: 'custom:1', name: 'Publisher', feedUrl: 'https://feeds.publisher.example/rss',
    articleHosts: ['publisher.example'],
  }]);
});
