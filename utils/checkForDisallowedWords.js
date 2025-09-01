const disallowedWords = require('./disallowedWords');

const containsDisallowedWords = (text) => {
  const words = text.toLowerCase().split(/\s+/);
  return disallowedWords.some(badWord => words.includes(badWord));
};

module.exports = containsDisallowedWords;