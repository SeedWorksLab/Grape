import React, { isValidElement, type ReactElement } from 'react';
import { SeedAccountRow } from '../../src/components/seed-account';
import SeedAccountSettings from '../../src/app/settings/account';
import type { TranslationKey } from '../../src/localization/translations';

const mockPush = jest.fn();
const mockCloud = {
  ready: true, custom: false, config: { url: 'https://project.supabase.co', key: 'sb_publishable_example12345678' },
  enabled: true, user: { email: 'reader@example.invalid' },
  profile: { username: 'Reader', picture: 'data:image/png;base64,iVBORw0KGgo=' },
  busy: false, syncing: false, conflicts: [], error: null, lastSync: null,
};
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('../../src/data/cloud-context', () => ({ useCloud: () => mockCloud }));
jest.mock('../../src/localization/language-context', () => {
  const { translate } = jest.requireActual<typeof import('../../src/localization/translations')>('../../src/localization/translations');
  return { useLanguage: () => ({ language: 'en', t: (key: TranslationKey) => translate('en', key) }) };
});
type Element = ReactElement<Record<string, unknown>>;
function elements(node: React.ReactNode): Element[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement<Record<string, unknown>>(node)) return [];
  return [node, ...elements(node.props.children as React.ReactNode)];
}
beforeEach(() => { jest.clearAllMocks(); mockCloud.enabled = true; });
afterEach(() => jest.restoreAllMocks());

test('Settings account header shows the pulled username/PNG and opens the account subpage', () => {
  const row = elements(SeedAccountRow()).find((item) => item.props.testID === 'settings-seed-account')!;
  expect(row.props.title).toBe('Reader');
  (row.props.onPress as () => void)();
  expect(mockPush).toHaveBeenCalledWith('/settings/account');
  const avatar = elements((row.props.left as () => React.ReactNode)()).find((item) => item.props.source)!;
  expect(avatar.props.source).toEqual({ uri: mockCloud.profile.picture });
});
test('the connected avatar and username are hidden when sync is disabled', () => {
  mockCloud.enabled = false;
  const row = elements(SeedAccountRow()).find((item) => item.props.testID === 'settings-seed-account')!;
  expect(row.props.title).toBe('Seed account');
  expect(elements((row.props.left as () => React.ReactNode)()).some((item) => item.props.source)).toBe(false);
});
test('signed-out account screen offers login, not signup or account creation', () => {
  const previous = mockCloud.user;
  (mockCloud as { user: unknown }).user = null;
  jest.spyOn(React, 'useState').mockImplementation(((initial?: unknown) => [initial, jest.fn()]) as typeof React.useState);
  try {
    const wrapper = SeedAccountSettings();
    const form = wrapper.type as (props: object) => React.ReactNode;
    const tree = elements(form(wrapper.props));
    const labels = tree.map((item) => item.props.children).filter((value): value is string => typeof value === 'string');
    expect(labels).toContain('Log in');
    expect(labels.some((label) => /sign.?up|create.*account|register/i.test(label))).toBe(false);
    expect(tree.some((item) => item.props.secureTextEntry === true)).toBe(true);
  } finally { mockCloud.user = previous; }
});
