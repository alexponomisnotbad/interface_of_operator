#!/usr/bin/env node

/**
 * Скрипт для отправки тестовых сообщений в NATS
 * Использование: node test-nats.js [scenario]
 * 
 * Сценарии:
 * - "black" (default): Распознана черная, требуется полностью хром
 * - "ok": Все в порядке
 */

import { connect } from 'nats';

const scenario = process.argv[2] || 'black';

async function sendTestMessage() {
  try {
    const nc = await connect({ servers: 'nats://localhost:4222' });
    console.log('✅ Подключено к NATS');

    if (scenario === 'ok') {
      // OK сценарий
      const okMessage = {
        status: 'OK',
        detected_detail: 'chrome',
        correct_detail: 'chrome'
      };

      console.log('\n📤 Отправка OK сообщения...');
      console.log('Распознана: полностью хром');
      console.log('Требуется: полностью хром');
      nc.publish('detail.detection', JSON.stringify(okMessage));
      
      setTimeout(() => nc.close(), 1000);
    } else {
      // NOT OK сценарий: распознана черная, требуется полностью хром
      const notOkMessage = {
        status: 'NOT OK',
        detected_detail: 'black',
        correct_detail: 'chrome',
        image_path: 'chrome.jpg'
      };

      console.log('\n📤 Отправка NOT OK сообщения...');
      console.log('❌ Распознана: полностью черная ручка');
      console.log('✅ Требуется: полностью хромированная ручка');
      nc.publish('detail.detection', JSON.stringify(notOkMessage));
      
      setTimeout(() => nc.close(), 1000);
    }

  } catch (err) {
    console.error('❌ Ошибка:', err.message);
    process.exit(1);
  }
}

sendTestMessage();
