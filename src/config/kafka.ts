import { Kafka } from 'kafkajs';
import logger from './logger';

const kafka = new Kafka({
  clientId: 'chataiapp-backend',
  brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
});

export const producer = kafka.producer();
export const consumer = kafka.consumer({ groupId: 'chat-group' });

export const connectKafka = async () => {
  try {
    await producer.connect();
    logger.info('Kafka Producer Connected');
    
    await consumer.connect();
    logger.info('Kafka Consumer Connected');
  } catch (error) {
    logger.error(`Error connecting to Kafka: ${error}`);
  }
};
