const NodeCache = require('node-cache');

// 60-second TTL for cached doctor listings
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

module.exports = cache;
