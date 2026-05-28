import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { startContinuousAlarm, stopContinuousAlarm, initAudioSystem } from './soundUtils';
import './App.css';

const API_BASE_URL = 'http://localhost:3001/api';

function App() {
  const [status, setStatus] = useState(null);
  const [details, setDetails] = useState({});
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [showDetailDropdown, setShowDetailDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastStatus, setLastStatus] = useState(null);
  
  // Используем ref для надежного отслеживания предыдущего статуса
  const prevStatusRef = useRef(null);

  // Инициализируем AudioContext при загрузке компонента
  useEffect(() => {
    initAudioSystem(); // Инициализируем систему звука
    
    const initAudio = () => {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        try {
          const ctx = new AudioContext();
          if (ctx.state === 'suspended') {
            ctx.resume();
          }
        } catch (e) {
          // Игнорируем ошибку
        }
      }
    };

    // Пытаемся инициализировать сразу, и также при первом клике
    initAudio();
    document.addEventListener('click', initAudio, { once: true });
    document.addEventListener('touchstart', initAudio, { once: true });

    return () => {
      document.removeEventListener('click', initAudio);
      document.removeEventListener('touchstart', initAudio);
    };
  }, []);

  // Fetch status periodically
  useEffect(() => {
    // Инициализируем AudioContext при первом взаимодействии
    const handleUserInteraction = () => {
      try {
        // Просто создаем AudioContext для инициализации
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
          const ctx = new AudioContext();
          if (ctx.state === 'suspended') {
            ctx.resume();
          }
        }
      } catch (e) {
        // Игнорируем ошибку
      }
    };

    // Добавляем слушатели на разные события
    const events = ['click', 'touchstart', 'keydown'];
    events.forEach(event => {
      document.addEventListener(event, handleUserInteraction, { once: true });
    });

    const fetchStatus = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/status`);
        const newStatus = response.data.message;
        const prevStatus = prevStatusRef.current;
        
        const shouldAlarm = newStatus && newStatus.status === 'NOT OK' && (!prevStatus || prevStatus.status !== 'NOT OK');
        
        setStatus(newStatus);

        // Запускаем циклическую тревогу при NOT OK (переход OK→NOT OK или первый раз)
        if (shouldAlarm) {
          startContinuousAlarm();
        }
        
        // Останавливаем тревогу при переходе в OK
        if (newStatus && newStatus.status === 'OK' && prevStatus && prevStatus.status === 'NOT OK') {
          stopContinuousAlarm();
        }

        // Обновляем ref для следующего цикла
        prevStatusRef.current = newStatus;
        setLastStatus(newStatus);
      } catch (err) {
        // Игнорируем ошибку
      }
    };

    // Fetch details
    const fetchDetails = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/details`);
        setDetails(response.data);
      } catch (err) {
        // Игнорируем ошибку
      }
    };

    fetchDetails();
    fetchStatus();

    // Poll status every 500ms
    const interval = setInterval(fetchStatus, 500);

    return () => {
      clearInterval(interval);
      events.forEach(event => {
        document.removeEventListener(event, handleUserInteraction);
      });
    };
  }, [lastStatus]);

  const handleCloseAlarm = async () => {
    try {
      setLoading(true);
      stopContinuousAlarm(); // Останавливаем тревогу
      await axios.post(`${API_BASE_URL}/close-alarm`);
      setStatus(null);
      setSelectedDetail(null);
    } catch (err) {
      // Игнорируем ошибку
    } finally {
      setLoading(false);
    }
  };

  const handleSendCorrection = async () => {
    if (!selectedDetail) return;

    try {
      setLoading(true);
      await axios.post(`${API_BASE_URL}/detail-correction`, {
        selected_detail: selectedDetail
      });
      alert(`Уточнение отправлено: ${selectedDetail}`);
      setSelectedDetail(null);
      setShowDetailDropdown(false);
    } catch (err) {
      // Игнорируем ошибку
      alert('Ошибка при отправке уточнения');
    } finally {
      setLoading(false);
    }
  };

  const isAlarmActive = status && status.status === 'NOT OK';

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-8 text-gray-800">
          Интерфейс оператора
        </h1>

        {/* Main Status Box */}
        <div
          className={`rounded-lg p-8 mb-8 text-center transition-all duration-300 ${
            isAlarmActive
              ? 'blink-red text-2xl font-bold'
              : 'status-ok text-2xl font-bold'
          }`}
          style={{ minHeight: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          {status ? (
            <div>
              <div className="mb-4">
                {status.status === 'NOT OK' ? '❌ NOT OK' : '✅ OK'}
              </div>
              {status.correct_detail && (
                <div className="text-lg font-semibold">
                  Нужная деталь: {details[status.correct_detail]?.name || status.correct_detail}
                </div>
              )}
            </div>
          ) : (
            <div className="text-gray-500">Ожидание сообщения...</div>
          )}
        </div>

        {/* Image and Detail Info */}
        {isAlarmActive && (
          <div className="bg-white rounded-lg p-8 mb-8 shadow-lg">
            {status.image && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-4">Изображение нужной детали:</h3>
                <img
                  src={`http://localhost:3001/images/${status.image}`}
                  alt={status.correct_detail}
                  className="max-w-full max-h-96 mx-auto rounded-lg border-2 border-gray-300"
                />
              </div>
            )}

            {/* Detail Correction Section */}
            <div className="border-t-2 pt-6">
              <h3 className="text-lg font-semibold mb-4">Уточнить деталь:</h3>

              {/* Dropdown */}
              <div className="relative mb-4">
                <button
                  onClick={() => setShowDetailDropdown(!showDetailDropdown)}
                  className="w-full px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                  disabled={loading}
                >
                  {selectedDetail ? details[selectedDetail]?.name : 'Выбрать деталь'}
                </button>

                {showDetailDropdown && (
                  <div className="absolute top-full left-0 right-0 bg-white border-2 border-blue-500 rounded-lg mt-1 shadow-lg z-10">
                    {Object.entries(details).map(([key, detail]) => (
                      <button
                        key={key}
                        onClick={() => {
                          setSelectedDetail(key);
                          setShowDetailDropdown(false);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-blue-100 transition-colors border-b last:border-b-0"
                      >
                        {detail.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Send Correction Button */}
              <button
                onClick={handleSendCorrection}
                disabled={!selectedDetail || loading}
                className="w-full px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors mb-4"
              >
                {loading ? 'Отправка...' : 'Отправить уточнение'}
              </button>

              {/* Close Alarm Button */}
              <button
                onClick={handleCloseAlarm}
                disabled={loading}
                className="w-full px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors mb-4"
              >
                {loading ? 'Закрытие...' : 'Закрыть тревогу'}
              </button>

              {/* Sound Control Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => startContinuousAlarm()}
                  className="px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors text-sm font-medium"
                >
                  🔊 Тест звука
                </button>
                <button
                  onClick={() => stopContinuousAlarm()}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm font-medium"
                >
                  🔇 Стоп звук
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Info Box */}
        {!isAlarmActive && status && (
          <div className="bg-white rounded-lg p-8 shadow-lg">
            <p className="text-lg text-gray-700">
              Система в порядке. Ожидание проверки новых деталей...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
