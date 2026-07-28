export type CreateUploadInput = {
  objectKey: string;
  contentType: string;
  sizeBytes: number;
  expiresInSeconds: number;
};

export interface ObjectStorage {
  createUploadUrl(input: CreateUploadInput): Promise<string>;
  createDownloadUrl(objectKey: string, fileName: string, expiresInSeconds: number): Promise<string>;
  stat(objectKey: string): Promise<{ sizeBytes: number; contentType?: string }>;
  remove(objectKey: string): Promise<void>;
}