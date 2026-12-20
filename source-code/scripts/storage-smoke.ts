import "dotenv/config";
import { randomUUID } from "node:crypto";
import { getStorageEnv } from "@/server/env";
import { createR2StorageAdapter } from "@/server/storage/r2Adapter";

/**
 * Two-bucket R2 smoke test (requires real R2 environment variables):
 * - presigned PUT + HEAD + presigned GET work on the private bucket,
 * - private objects are not reachable through the public catalogue URL,
 * - presigned PUT + GET work on the public catalogue bucket,
 * - smoke objects are cleaned up afterwards.
 * Run: npm run storage:smoke
 */
async function main(): Promise<void> {
  const env = getStorageEnv();
  const storage = createR2StorageAdapter(env);
  const publicBaseUrl = env.R2_PUBLIC_BASE_URL.replace(/\/+$/u, "");
  const runId = randomUUID();
  const payload = new TextEncoder().encode(`clothing-studio-storage-smoke:${runId}`);
  const privateKey = `users/smoke/${runId}/probe.txt`;
  const publicKey = `garments/_smoke/${runId}/probe.txt`;
  const checks: string[] = [];

  try {
    const privatePutUrl = await storage.presignPut({
      bucket: "private",
      key: privateKey,
      contentType: "text/plain",
      contentLength: payload.byteLength,
      expiresInSeconds: 60,
    });
    const privatePut = await fetch(privatePutUrl, {
      method: "PUT",
      headers: { "Content-Type": "text/plain" },
      body: payload,
    });
    if (!privatePut.ok) {
      throw new Error(`Private presigned PUT failed with HTTP ${privatePut.status}.`);
    }
    checks.push("private presigned PUT");

    const privateHead = await storage.headObject("private", privateKey);
    if (!privateHead.exists || privateHead.sizeBytes !== payload.byteLength) {
      throw new Error("Private object HEAD did not match the uploaded payload.");
    }
    checks.push("private HEAD");

    const publicProbe = await fetch(`${publicBaseUrl}/${privateKey}`);
    if (publicProbe.ok) {
      throw new Error("Private object is reachable through the public catalogue URL.");
    }
    checks.push(`private object denied on public URL (HTTP ${publicProbe.status})`);

    const privateGetUrl = await storage.presignGet({
      bucket: "private",
      key: privateKey,
      expiresInSeconds: 60,
    });
    const privateGet = await fetch(privateGetUrl);
    if (!privateGet.ok || (await privateGet.text()) !== new TextDecoder().decode(payload)) {
      throw new Error(`Private presigned GET failed with HTTP ${privateGet.status}.`);
    }
    checks.push("private presigned GET");

    const publicPutUrl = await storage.presignPut({
      bucket: "public",
      key: publicKey,
      contentType: "text/plain",
      contentLength: payload.byteLength,
      expiresInSeconds: 60,
    });
    const publicPut = await fetch(publicPutUrl, {
      method: "PUT",
      headers: { "Content-Type": "text/plain" },
      body: payload,
    });
    if (!publicPut.ok) {
      throw new Error(`Public bucket presigned PUT failed with HTTP ${publicPut.status}.`);
    }
    checks.push("public presigned PUT");

    const publicGetUrl = await storage.presignGet({
      bucket: "public",
      key: publicKey,
      expiresInSeconds: 60,
    });
    const publicGet = await fetch(publicGetUrl);
    if (!publicGet.ok || (await publicGet.text()) !== new TextDecoder().decode(payload)) {
      throw new Error(`Public bucket presigned GET failed with HTTP ${publicGet.status}.`);
    }
    checks.push("public presigned GET");

    console.log(JSON.stringify({ ok: true, checks }, null, 2));
  } finally {
    await Promise.allSettled([
      storage.deleteObject("private", privateKey),
      storage.deleteObject("public", publicKey),
    ]);
  }
}

main().catch((error: unknown) => {
  console.error(
    `Storage smoke test failed: ${error instanceof Error ? error.message : "unknown error"}`,
  );
  process.exitCode = 1;
});
