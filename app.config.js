const base = require('./app.json').expo;

module.exports = () => {
  const flag = process.env.GRAPE_PROVIDER_DEBUG;
  if (flag && flag !== '0' && flag !== '1') throw new Error('GRAPE_PROVIDER_DEBUG must be 0 or 1');
  const enabled = flag === '1';
  return {
    ...base,
    ...(enabled ? {
      name: 'Grape Provider Debug',
      scheme: 'grape-provider-debug',
      android: { ...base.android, package: 'lab.seedworks.grape.providerdebug' },
    } : {}),
    extra: { ...base.extra, providerDebug: enabled },
    plugins: [...base.plugins, './plugins/with-small-apks', ['./plugins/provider-debug', { enabled }]],
  };
};
