const { S3Client, DeleteObjectCommand, HeadObjectCommand } = require("@aws-sdk/client-s3");
const { jsonResponse, parseJsonBody } = require("../utils/response");

const s3 = new S3Client({});
const BUCKET = process.env.BUCKET_NAME;

exports.handler = async (event) => {
  try {
    let key = "";
    try {
      const body = parseJsonBody(event);
      key = typeof body.key === "string" ? body.key.trim() : "";
    } catch {
      key = "";
    }
    if (!key && event?.queryStringParameters?.key) {
      key = String(event.queryStringParameters.key).trim();
    }

    if (!key || key.includes("..")) {
      return jsonResponse(400, { message: "Valid object key is required.", code: "INVALID_KEY" });
    }

    try {
      await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
    } catch (headErr) {
      if (headErr?.name === "NotFound" || headErr?.$metadata?.httpStatusCode === 404) {
        return jsonResponse(404, { message: "Object not found.", code: "NOT_FOUND" });
      }
      throw headErr;
    }

    await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));

    return jsonResponse(200, {
      deleted: true,
      key,
    });
  } catch (err) {
    console.error("[deleteFile error]", err);
    return jsonResponse(500, { message: "Failed to delete object.", code: "DELETE_ERROR" });
  }
};