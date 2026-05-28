import express from 'express';
import cors from 'cors';
import { connect } from 'nats';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const NATS_URL = process.env.NATS_URL || 'nats://localhost:4222';

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb' }));

// Serve images statically
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use('/images', express.static(path.join(__dirname, '../images')));

// Детали с их описанием
const DETAILS = {
  'chrome': { name: 'Полностью хром', image: 'chrome.png' },
  'black': { name: 'Полностью черный', image: 'black.png' },
  'black_chrome': { name: 'Черная ручка с хромовым кантиком', image: 'black_chrome.png' }
};

let lastMessage = null;
let connectedClients = [];

// WebSocket альтернатива - используем polling/SSE
app.get('/api/status', (req, res) => {
  res.json({
    message: lastMessage || {
      status: 'OK',
      detail: 'unknown',
      correct_detail: null,
      image: null,
      timestamp: new Date()
    }
  });
});

app.post('/api/detail-correction', (req, res) => {
  const { selected_detail } = req.body;
  
  if (!selected_detail || !DETAILS[selected_detail]) {
    return res.status(400).json({ error: 'Invalid detail selected' });
  }

  // Здесь будет отправка на сторонний сервер
  console.log(`Detail correction sent: ${selected_detail}`);
  
  res.json({ 
    success: true, 
    message: `Correction sent for detail: ${selected_detail}` 
  });
});

app.post('/api/close-alarm', (req, res) => {
  lastMessage = null;
  res.json({ success: true });
});

app.get('/api/details', (req, res) => {
  res.json(DETAILS);
});

// Test endpoint для отправки тестовых сообщений
app.post('/api/test-message', (req, res) => {
  const { scenario } = req.body;
  
  let testMessage;
  
  if (scenario === 'black_to_chrome') {
    testMessage = {
      status: 'NOT OK',
      detected_detail: 'black',
      correct_detail: 'chrome',
      image_path: 'chrome.png'
    };
  } else if (scenario === 'ok') {
    testMessage = {
      status: 'OK',
      detected_detail: 'chrome',
      correct_detail: 'chrome'
    };
  } else {
    return res.status(400).json({ error: 'Unknown scenario' });
  }
  
  lastMessage = {
    status: testMessage.status,
    detail: testMessage.detected_detail,
    correct_detail: testMessage.correct_detail,
    image: testMessage.image_path || null,
    timestamp: new Date()
  };
  
  console.log(`Test message sent: ${JSON.stringify(testMessage)}`);
  res.json({ success: true, message: testMessage });
});

// NATS Connection
async function startNatsListener() {
  try {
    const nc = await connect({ servers: NATS_URL });
    console.log(`Connected to NATS at ${NATS_URL}`);

    // Subscribe to detail messages
    const sub = nc.subscribe('detail.detection');
    
    (async () => {
      for await (const msg of sub) {
        try {
          const data = JSON.parse(new TextDecoder().decode(msg.data));
          console.log('Message received from NATS:', data);
          
          lastMessage = {
            status: data.status || 'NOT OK',
            detail: data.detected_detail || 'unknown',
            correct_detail: data.correct_detail || null,
            image: data.image_path || DETAILS[data.correct_detail]?.image || null,
            timestamp: new Date()
          };
        } catch (err) {
          console.error('Error parsing NATS message:', err);
        }
      }
    })();

  } catch (err) {
    console.error('NATS connection error:', err);
    console.log('Continuing without NATS connection...');
  }
}

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startNatsListener();
});
