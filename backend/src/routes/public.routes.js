import express from 'express';
import { prisma } from '../config/prisma.js';

const router = express.Router();

router.get('/metadata', async (req, res, next) => {
  try {
    const [colleges, branches, degrees] = await Promise.all([
      prisma.college.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
      prisma.branch.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } }),
      prisma.degree.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } }),
    ]);
    res.json({ colleges, branches, degrees });
  } catch (err) {
    next(err);
  }
});

export default router;
