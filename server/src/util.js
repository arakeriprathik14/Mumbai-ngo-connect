// Lets route handlers be async without try/catch
export const w = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
