const { loadPrefs, savePrefs } = require("../lib/userPrefs");

async function getPrefs(req, res, next) {
  try {
    return res.json({ prefs: await loadPrefs(req.authUserId) });
  } catch (err) {
    return next(err);
  }
}

async function updatePrefs(req, res, next) {
  try {
    const result = await savePrefs(req.authUserId, req.body);
    if (result.error) return res.status(400).json({ error: result.error });
    return res.json({ prefs: result.prefs });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getPrefs, updatePrefs };
