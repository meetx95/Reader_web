const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
const httpError = (status, message) =>
  Object.assign(new Error(message), { status, expose: true });
module.exports = { wrap, httpError };
