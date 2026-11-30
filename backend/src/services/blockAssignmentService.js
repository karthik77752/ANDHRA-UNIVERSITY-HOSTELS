import { prisma } from '../config/prisma.js';

/**
 * Pure rule matcher for block assignment.
 * Rules must be pre-sorted by `priority` ascending (lowest number = highest priority).
 * Null values on a rule field act as wildcards ("any").
 */
export function matchBlockRule(student, rules) {
  const activeRules = [...rules]
    .filter((r) => r.isActive)
    .sort((a, b) => a.priority - b.priority);

  const studentGender = (student.gender || '').toUpperCase();
  const studentYear = String(student.yearOfStudy || '').trim();

  for (const rule of activeRules) {
    if ((rule.gender || '').toUpperCase() !== studentGender) {
      continue;
    }
    if (rule.degreeId && rule.degreeId !== student.degreeId) {
      continue;
    }
    if (rule.branchId && rule.branchId !== student.branchId) {
      continue;
    }
    if (rule.yearOfStudy && String(rule.yearOfStudy).trim() !== studentYear) {
      continue;
    }
    return rule;
  }

  return null;
}

export async function resolveAssignedBlock(student, prismaClient = prisma) {
  const rules = await prismaClient.blockRule.findMany({
    where: { isActive: true },
    orderBy: { priority: 'asc' },
    include: {
      targetBlock: true,
      degree: true,
      branch: true,
    },
  });

  const matched = matchBlockRule(student, rules);
  if (matched?.targetBlock && matched.targetBlock.isActive) {
    return {
      block: matched.targetBlock,
      matchedRule: matched,
    };
  }

  // Fallback to first active block matching gender if no explicit rule matched
  const fallbackBlock = await prismaClient.block.findFirst({
    where: {
      isActive: true,
      OR: [{ genderAllowed: student.gender }, { genderAllowed: 'ANY' }],
    },
    orderBy: { code: 'asc' },
  });

  return {
    block: fallbackBlock,
    matchedRule: null,
  };
}
