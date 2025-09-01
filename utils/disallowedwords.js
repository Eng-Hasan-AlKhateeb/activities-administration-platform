const { english, arabic } = require('../utils/disallowed_words.json');

module.exports = [
  ...english,
  ...arabic
];