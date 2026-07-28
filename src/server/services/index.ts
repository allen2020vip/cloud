import { FileService } from "./file-service";
import { S3ObjectStorage } from "@/server/storage/s3-storage";

export const fileService = () => new FileService(new S3ObjectStorage());