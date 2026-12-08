const base = require('./app.json').expo;

module.exports = () => ({
  ...base,
  plugins: [...base.plugins, './plugins/with-small-apks'],
});
