import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { Notification } from '../models/Notification.js';

const router = Router();

router.use(authenticate);

router.get('/', async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20).lean(),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);
  res.json({
    unread,
    items: items.map((n) => ({
      id: n._id.toString(),
      complaintId: n.complaintId,
      complaint: n.complaint.toString(),
      type: n.type,
      status: n.status,
      department: n.department ?? null,
      note: n.note ?? null,
      read: n.read,
      createdAt: n.createdAt,
    })),
  });
});

router.post('/read-all', async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
  res.json({ ok: true });
});

export default router;
