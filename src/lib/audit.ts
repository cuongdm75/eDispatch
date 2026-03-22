import { prisma } from '@/lib/prisma';

export async function createAuditLog(params: {
  entityType: string;
  entityId: string;
  action: string;
  prevValue?: unknown;
  newValue?: unknown;
  userId?: string;
  userName?: string;
  reason?: string;
}) {
  return prisma.auditLog.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      prevValue: params.prevValue ? JSON.stringify(params.prevValue) : null,
      newValue: params.newValue ? JSON.stringify(params.newValue) : null,
      userId: params.userId,
      userName: params.userName,
      reason: params.reason,
    },
  });
}

export async function getAuditLogs(params: {
  entityType?: string;
  entityId?: string;
  action?: string;
  from?: Date;
  to?: Date;
  limit?: number;
  offset?: number;
}) {
  const where: Record<string, unknown> = {};
  if (params.entityType) where.entityType = params.entityType;
  if (params.entityId) where.entityId = params.entityId;
  if (params.action) where.action = params.action;
  if (params.from || params.to) {
    where.timestamp = {};
    if (params.from) (where.timestamp as Record<string, Date>).gte = params.from;
    if (params.to) (where.timestamp as Record<string, Date>).lte = params.to;
  }

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: params.limit || 50,
      skip: params.offset || 0,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { logs, total };
}
