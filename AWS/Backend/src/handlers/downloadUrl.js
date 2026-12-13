const { S3Client, GetObjectCommand, HeadObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { jsonResponse, parseJsonBody } = require("../utils/response");

const s3 = new S3Client({});
const BUCKET = process.env.BUCKET_NAME;
const TTL = Number(process.env.PRESIGN_TTL_SEC || 300);

exports.handler = async (event) => {
  try {
    const body = parseJsonBody(event);
    const key = typeof body.key === "string" ? body.key.trim() : "";

    if (!key || key.includes("..")) {
      return jsonResponse(400, { message: "Valid object key is required.", code: "INVALID_KEY" });
    }

    try {
      await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
    } catch (headErr) {
      if (headErr?.name === "NotFound" || headErr?.$metadata?.httpStatusCode === 404) {
        return jsonResponse(404, { message: "Object not found in bucket.", code: "NOT_FOUND" });
      }
      throw headErr;
    }

    const fileName = key.split("/").pop() || "download";
    const command = new GetObjectCommand({
      Bucket: BUCKET,
      Key: key,
      ResponseContentDisposition: `attachment; filename="${fileName.replace(/"/g, "")}"`,
    });

    const downloadUrl = await getSignedUrl(s3, command, { expiresIn: TTL });

    return jsonResponse(200, {
      downloadUrl,
      fileName,
      expiresIn: TTL,
    });
  } catch (err) {
    console.error("[downloadUrl error]", err);
    return jsonResponse(500, { message: "Failed to generate download URL.", code: "DOWNLOAD_URL_ERROR" });
  }
};