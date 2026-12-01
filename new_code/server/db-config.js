require("dotenv").config();
const { databaseOptions } = require('./database-options');
// Keep legacy imports consistent with API, resume-builder, and session TLS settings.
module.exports = databaseOptions();
