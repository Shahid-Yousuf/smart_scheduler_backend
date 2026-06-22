/**
 * Catches errors thrown in async controller actions and forwards them to next().
 */
const asyncWrapper = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};

module.exports = asyncWrapper;
