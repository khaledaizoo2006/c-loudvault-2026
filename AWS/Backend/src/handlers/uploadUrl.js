const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { jsonResponse, parseJsonBody, sanitizeFileName } = require("../utils/response");

const s3 = new S3Client({});
const BUCKET = process.env.BUCKET_NAME;
const TTL = Number(process.env.PRESIGN_TTL_SEC || 300);

exports.handler = async (event) => {
  try {
    const body = parseJsonBody(event);
    const safeName = sanitizeFileName(body.fileName);
    const contentType =
      typeof body.contentType === "string" && body.contentType.trim()
        ? body.contentType.trim()
        : "application/octet-stream";

    if (!body.fileName || typeof body.fileName !== "string") {
      return jsonResponse(400, { message: "fileName is required.", code: "INVALID_INPUT" });
    }

    // ملاحظة أمنية: لو فيه تعدد مستخدمين، استخرج userId من JWT/Authorizer claims هنا وليس من body المتصفح
    const folder = contentType.startsWith("image/") ? "images" : "uploads";
    const key = `${folder}/${Date.now()}-${safeName}`;

    const command = new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      ContentType: contentType,
    });

    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: TTL });

    return jsonResponse(200, {
      uploadUrl,
      key,
      contentType,
      expiresIn: TTL,
    });
  } catch (err) {
    console.error("[uploadUrl error]", err);
    return jsonResponse(500, { message: "Failed to generate upload URL.", code: "UPLOAD_URL_ERROR" });
  }
};