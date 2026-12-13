const { S3Client, ListObjectsV2Command } = require("@aws-sdk/client-s3");
const { jsonResponse } = require("../utils/response");

const s3 = new S3Client({});
const BUCKET = process.env.BUCKET_NAME;

exports.handler = async () => {
  try {
    let totalBytes = 0;
    let objectCount = 0;
    let continuationToken;

    do {
      const res = await s3.send(
        new ListObjectsV2Command({
          Bucket: BUCKET,
          ContinuationToken: continuationToken,
        })
      );
      for (const item of res.Contents || []) {
        totalBytes += Number(item.Size || 0);
        objectCount += 1;
      }
      continuationToken = res.IsTruncated ? res.NextContinuationToken : undefined;
    } while (continuationToken);

    return jsonResponse(200, {
      totalBytes,
      objectCount,
    });
  } catch (err) {
    console.error("[storageUsage error]", err);
    return jsonResponse(500, { message: "Failed to calculate storage usage.", code: "USAGE_ERROR" });
  }
};