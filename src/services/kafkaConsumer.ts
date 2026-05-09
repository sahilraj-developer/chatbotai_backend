import { consumer } from '../config/kafka';
import Message from '../models/Message';
import { getAiResponse } from './aiService';
import logger from '../config/logger';

export const startChatConsumer = async () => {
  try {
    await consumer.subscribe({ topic: 'chat-messages', fromBeginning: false });

    await consumer.run({
      eachMessage: async ({ message }) => {
        if (!message.value) return;

        const { messageId, userId, text } = JSON.parse(message.value.toString());
        logger.info(`Kafka Consumer processing message for userId: ${userId}`);

        try {
          // Get Response from AI
          const aiResponseText = await getAiResponse(text);

          // Save AI Response to DB
          const aiMessage = new Message({
            userId,
            sender: 'bot',
            text: aiResponseText,
          });

          await aiMessage.save();
          logger.info(`AI Response saved for userId: ${userId}`);
          
          // In a real app, we would emit this back via WebSocket or SSE to the mobile app
        } catch (error) {
          logger.error(`Error processing AI message: ${error}`);
        }
      },
    });
  } catch (error) {
    logger.error(`Failed to start Kafka consumer: ${error}`);
  }
};
