const NodeCache = require('node-cache');

// Single shared in-memory cache, 60 second TTL by default.
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

const DOCTORS_KEY = 'doctors:all';

module.exports = { cache, DOCTORS_KEY };
