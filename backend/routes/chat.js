import express from 'express';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import multer from 'multer';
import path from 'path';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname)
  }
});

const upload = multer({ storage });

// Get messages between two users
router.get('/messages/:userId1/:userId2', protect, async (req, res) => {
  try {
    const { userId1, userId2 } = req.params;
    const room = [userId1, userId2].sort().join('_');

    const messages = await Message.find({ room })
      .populate('sender', 'name email')
      .populate('receiver', 'name email')
      .sort({ createdAt: 1 });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Send message
router.post('/messages', protect, async (req, res) => {
  try {
    const { receiverId, content, messageType } = req.body;
    const room = [req.user.id, receiverId].sort().join('_');

    const message = new Message({
      room,
      sender: req.user.id,
      receiver: receiverId,
      content,
      messageType
    });

    await message.save();
    await message.populate('sender', 'name email');
    await message.populate('receiver', 'name email');

    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Upload file
router.post('/upload', protect, upload.single('file'), async (req, res) => {
  try {
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ url: fileUrl, fileName: req.file.originalname });
  } catch (error) {
    res.status(500).json({ message: 'File upload failed' });
  }
});

export default router;