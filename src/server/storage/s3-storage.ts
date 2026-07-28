import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getEnv } from "@/server/config/env";
import type { CreateUploadInput, ObjectStorage } from "./object-storage";

function encodeDispositionFileName(fileName: string): string {
  return encodeURIComponent(fileName).replace(/[!'()*]/g, (char) =>
    `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

export class S3ObjectStorage implements ObjectStorage {
  private readonly client: S3Client;
  private readonly signingClient: S3Client;
  private readonly bucket: string;

  constructor() {
    const env = getEnv();
    const clientOptions = {
      region: env.S3_REGION,
      forcePathStyle: env.S3_FORCE_PATH_STYLE === "true",
      credentials: { accessKeyId: env.S3_ACCESS_KEY, secretAccessKey: env.S3_SECRET_KEY },
    };
    this.bucket = env.S3_BUCKET;
    this.client = new S3Client({ ...clientOptions, endpoint: env.S3_ENDPOINT });
    this.signingClient = new S3Client({ ...clientOptions, endpoint: env.S3_PUBLIC_ENDPOINT ?? env.S3_ENDPOINT });
  }

  createUploadUrl(input: CreateUploadInput): Promise<string> {
    return getSignedUrl(
      this.signingClient,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.objectKey,
        ContentType: input.contentType,
        ContentLength: input.sizeBytes,
      }),
      { expiresIn: input.expiresInSeconds },
    );
  }

  createDownloadUrl(objectKey: string, fileName: string, expiresInSeconds: number): Promise<string> {
    return getSignedUrl(
      this.signingClient,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: objectKey,
        ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeDispositionFileName(fileName)}`,
      }),
      { expiresIn: expiresInSeconds },
    );
  }

  async stat(objectKey: string): Promise<{ sizeBytes: number; contentType?: string }> {
    const result = await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: objectKey }));
    return { sizeBytes: result.ContentLength ?? 0, contentType: result.ContentType };
  }

  async remove(objectKey: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: objectKey }));
  }
}