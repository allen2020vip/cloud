import type { Prisma } from "@/generated/prisma/client";

export async function chargeQuota(
  tx: Prisma.TransactionClient,
  userId: string,
  sizeBytes: bigint,
): Promise<void> {
  const affected = await tx.$executeRaw`
    UPDATE \`User\`
    SET \`usedBytes\` = \`usedBytes\` + ${sizeBytes}, \`updatedAt\` = NOW(3)
    WHERE \`id\` = ${userId}
      AND \`usedBytes\` + ${sizeBytes} <= \`quotaBytes\`
  `;

  if (affected !== 1) throw new Error("QUOTA_EXCEEDED");
}