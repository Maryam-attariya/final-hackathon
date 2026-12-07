// Strips Mongo operators ($...) and dotted keys from user input to stop NoSQL injection.
function clean(obj) {
  if (Array.isArray(obj)) return obj.map(clean);
  if (obj && typeof obj === 'object') {
    for (const key of Object.keys(obj)) {
      if (key.startsWith('$') || key.includes('.')) delete obj[key];
      else obj[key] = clean(obj[key]);
    }
  }
  return obj;
}

module.exports = (req, _res, next) => {
  if (req.body) clean(req.body);
  if (req.query) clean(req.query);
  if (req.params) clean(req.params);
  next();
};
