import { deleteStory, getStories, savePreference, saveStory } from '../src/database/today';
import { createStory } from '../src/services/topics';
import { MIGRATIONS } from '../src/database/migrations';

const mockRunAsync = jest.fn().mockResolvedValue(undefined);
const mockGetAllAsync = jest.fn();
const mockTransaction = jest.fn(async (callback: (tx: { runAsync: typeof mockRunAsync }) => Promise<void>) =>
  callback({ runAsync: mockRunAsync })
);
jest.mock('../src/database/database', () => ({
  getDatabase: jest.fn(async () => ({ getAllAsync: mockGetAllAsync, withExclusiveTransactionAsync: mockTransaction })),
}));
beforeEach(() => { jest.clearAllMocks(); });

test('weather opt-in and followed stories use exclusive transactions', async () => {
  const story = createStory('Rail strike', 'Vienna rail strike', '', '');
  await savePreference('weather', { enabled: false, city: null });
  await saveStory(story);
  expect(mockTransaction).toHaveBeenCalledTimes(2);
  expect(mockRunAsync.mock.calls[0][0]).toContain('INSERT INTO app_preferences');
  expect(mockRunAsync.mock.calls[1][0]).toContain('INSERT INTO followed_stories');
  mockGetAllAsync.mockResolvedValue([{ data: JSON.stringify(story) }]);
  expect(await getStories()).toEqual([story]);
});
test('unfollowing does not remove news, decisions or queue items', async () => {
  await deleteStory('one');
  expect(mockRunAsync.mock.calls).toEqual([['DELETE FROM followed_stories WHERE id = ?', 'one']]);
  expect(MIGRATIONS[3].id).toBe(4);
  expect(MIGRATIONS[3].sql).not.toMatch(/DROP|DELETE|articles|decisions/);
});
test('write failures propagate instead of pretending a follow was saved', async () => {
  mockRunAsync.mockRejectedValueOnce(new Error('disk full'));
  await expect(saveStory(createStory('Rail', 'rail strike', '', ''))).rejects.toThrow('disk full');
});
