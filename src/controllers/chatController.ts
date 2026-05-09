import { Request, Response } from 'express';
import { producer } from '../config/kafka';
import Message from '../models/Message';
import logger from '../config/logger';

export const sendMessage = async (req: Request, res: Response) => {
  const { userId, text } = req.body; // In production, userId comes from JWT auth middleware

  if (!userId || !text) {
    return res.status(400).json({ message: 'userId and text are required' });
  }

  try {
    // 1. Save user message to DB
    const userMessage = new Message({ userId, sender: 'user', text });
    await userMessage.save();

    // 2. Publish to Kafka to be processed by the AI worker asynchronously
    await producer.send({
      topic: 'chat-messages',
      messages: [
        { value: JSON.stringify({ messageId: userMessage._id, userId, text }) },
      ],
    });

    logger.info(`Message saved and sent to Kafka topic chat-messages for userId: ${userId}`);

    res.status(200).json({ success: true, message: userMessage });
  } catch (error) {
    logger.error(`Error sending message: ${error}`);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getHistory = async (req: Request, res: Response) => {
  const { userId } = req.params;

  try {
    const messages = await Message.find({ userId }).sort({ createdAt: 1 });
    res.status(200).json(messages);
  } catch (error) {
    logger.error(`Error fetching history: ${error}`);
    res.status(500).json({ message: 'Server error' });
  }
};
