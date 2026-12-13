const { jsonResponse } = require("../utils/response");

exports.handler = async () => {
  return jsonResponse(200, {
    status: "ok",
    service: "cloudvault-s3-api",
    timestamp: new Date().toISOString(),
  });
};