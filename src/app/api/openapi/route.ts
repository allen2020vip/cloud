import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    openapi: "3.1.0",
    info: { title: "艾伦云储存 API", version: "1.0.0", description: "Private file storage API with Bearer API key authentication." },
    servers: [{ url: "/api/v1" }],
    security: [{ bearerAuth: [] }],
    paths: {
      "/files": { get: { summary: "List and search files", parameters: [{ name: "q", in: "query", schema: { type: "string" } }, { name: "folderId", in: "query", schema: { type: "string", format: "uuid" } }, { name: "cursor", in: "query", schema: { type: "string", format: "uuid" } }, { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100 } }, { name: "trash", in: "query", schema: { type: "boolean" } }], responses: { "200": { description: "Paginated file collection and storage usage" } } } },
      "/files/{id}": { patch: { summary: "Rename, move, or restore a file", responses: { "200": { description: "Updated file" } } }, delete: { summary: "Move a file to trash", responses: { "200": { description: "Deleted file" } } } },
      "/files/batch": { post: { summary: "Move, delete, or restore up to 100 files", responses: { "200": { description: "Batch operation result" } } } },
      "/folders": { get: { summary: "List folders", responses: { "200": { description: "Folder collection" } } }, post: { summary: "Create a folder", responses: { "201": { description: "Created folder" } } } },
      "/folders/{id}": { patch: { summary: "Rename or move a folder", responses: { "200": { description: "Updated folder" } } }, delete: { summary: "Delete an empty folder", responses: { "200": { description: "Deleted folder" } } } },
      "/uploads": { post: { summary: "Create a presigned upload session", responses: { "201": { description: "Upload session" } } } },
      "/uploads/complete": { post: { summary: "Verify and complete an upload", responses: { "200": { description: "Ready file" } } } },
      "/files/{id}/download": { post: { summary: "Create a temporary download URL", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { "200": { description: "Download URL" } } } },
      "/shares": { get: { summary: "List share links", responses: { "200": { description: "Share collection" } } }, post: { summary: "Create a share link", responses: { "201": { description: "Share link" } } } },
      "/shares/{id}": { patch: { summary: "Enable or disable a share link", responses: { "200": { description: "Updated share link" } } }, delete: { summary: "Delete a share link", responses: { "200": { description: "Deleted share link" } } } },
      "/api-keys": { get: { summary: "List API keys", responses: { "200": { description: "API key collection" } } }, post: { summary: "Create an API key", responses: { "201": { description: "API key secret is returned once" } } } },
      "/api-keys/{id}": { delete: { summary: "Revoke an API key", responses: { "200": { description: "Revoked API key" } } } },
    },
    components: { securitySchemes: { bearerAuth: { type: "http", scheme: "bearer" } } },
  });
}