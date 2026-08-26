import { PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2Client, BUCKET_NAME } from "../config/r2.js";

const UPLOAD_URL_EXPIRY_SECONDS = 15 * 60;
const STREAM_URL_EXPIRY_SECONDS = 60 * 60;

export async function generateUploadUrl(objectKey, contentType) {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: objectKey,
    ContentType: contentType,
  });

  const url = await getSignedUrl(r2Client, command, {
    expiresIn: UPLOAD_URL_EXPIRY_SECONDS,
  });

  return url;
}

export async function generateStreamUrl(objectKey) {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: objectKey,
  });

  const url = await getSignedUrl(r2Client, command, {
    expiresIn: STREAM_URL_EXPIRY_SECONDS,
  });

  return url;
}
