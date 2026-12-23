const express = require("express");
const { getPrefs, updatePrefs } = require("../controllers/prefsController");
const authRequired = require("../middleware/authRequired");

const router = express.Router();

router.get("/", authRequired, getPrefs);
router.patch("/", authRequired, updatePrefs);

module.exports = router;
