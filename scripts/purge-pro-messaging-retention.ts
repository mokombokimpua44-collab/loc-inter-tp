/**
 * Purge les fils messagerie pro dont la date de rétention RGPD est dépassée (cascade messages / offres / notifs).
 *
 * Usage : `npm run purge:pro-messaging`
 * Prérequis : `DATABASE_URL`, tables `btp_skeleton.pro_messaging_*`.
 */
import { getPrisma } from "../packages/db/src/client";

async function main() {
  const prisma = getPrisma();
  const now = new Date();
  const result = await prisma.proMessagingThread.deleteMany({
    where: { retentionExpiresAt: { lt: now } },
  });
  // eslint-disable-next-line no-console -- script CLI
  console.log(`purge:pro-messaging — ${result.count} fil(s) supprimé(s) (cascade).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    const prisma = getPrisma();
    await prisma.$disconnect();
  });
