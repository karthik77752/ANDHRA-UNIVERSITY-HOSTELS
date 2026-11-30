import { prisma } from '../config/prisma.js';

export async function logAudit({
  actorUserId = null,
  actorRole = 'SYSTEM',
  actorName = 'System',
  action,
  entityType,
  entityId = null,
  details = null,
  ipAddress = null,
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId,
        actorRole,
        actorName,
        action,
        entityType,
        entityId: entityId ? String(entityId) : null,
        details: details ? (typeof details === 'string' ? details : JSON.stringify(details)) : null,
        ipAddress,
      },
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}
