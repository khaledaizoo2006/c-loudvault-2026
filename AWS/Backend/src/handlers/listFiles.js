const { S3Client, ListObjectsV2Command } = require("@aws-sdk/client-s3");
const { jsonResponse } = require("../utils/response");

const s3 = new S3Client({});
const BUCKET = process.env.BUCKET_NAME;

function guessContentType(key = "") {
  const ext = key.split(".").pop().toLowerCase();
  const map = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    gif: "image/gif",
    pdf: "application/pdf",
    json: "application/json",
    txt: "text/plain",
    md: "text/markdown",
    csv: "text/csv",
    zip: "application/zip",
  };
  return map[ext] || "application/octet-stream";
}

exports.handler = async (event) => {
  try {
    const token = event?.queryStringParameters?.continuationToken || undefined;
    const cmd = new ListObjectsV2Command({
      Bucket: BUCKET,
      ContinuationToken: token,
      MaxKeys: 200,
    });

    const res = await s3.send(cmd);
    const contents = res.Contents || [];

    const files = contents.map((obj) => {
      const key = obj.Key || "";
      const fileName = key.split("/").pop() || key;
      return {
        key,
        fileName,
        size: Number(obj.Size || 0),
        contentType: guessContentType(key),
        lastModified: obj.LastModified ? new Date(obj.LastModified).toISOString() : new Date().toISOString(),
      };
    });

    return jsonResponse(200, {
      files,
      nextToken: res.NextContinuationToken || null,
    });
  } catch (err) {
    console.error("[listFiles error]", err);
    return jsonResponse(500, { message: "Failed to list files.", code: "LIST_FILES_ERROR" });
  }
};