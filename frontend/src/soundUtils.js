// Экспортируем функции в window для отладки и управления
export const initAudioSystem = () => {
  initAudioContext();
  window.startAlarm = startContinuousAlarm;
  window.stopAlarm = stopContinuousAlarm;
};

// Переиспользуемый AudioContext и состояние для циклической тревоги
let audioContext = null;
let masterGain = null;
let isAlarmPlaying = false;
let nextNoteTime = 0; // Время для запуска следующей ноты
let noteIndex = 0; // Индекс текущей ноты в мелодии
let scheduleAheadTime = 0.1; // Расписываем ноты за 100ms до их начала
let scheduleLoopId = null;

const initAudioContext = () => {
  if (!audioContext) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      return false;
    }
    
    audioContext = new AudioContext();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.4; // 40% громкость
    masterGain.connect(audioContext.destination);
    
    // Экспортируем для отладки
    window.audioContextDebug = audioContext;
  }
  
  // Если контекст suspended, resumeим
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(e => {
      // Игнорируем ошибку
    });
  }
  
  return true;
};

// Мелодия для тревоги - приятная и узнаваемая
const ALARM_MELODY = [
  // Тревожный мотив (повышение)
  { freq: 523, duration: 0.15 },  // C5
  { freq: 587, duration: 0.15 },  // D5
  { freq: 659, duration: 0.15 },  // E5
  { freq: 784, duration: 0.15 },  // G5
  
  // Пауза
  { freq: 0, duration: 0.1 },
  
  // Спуск (понижение)
  { freq: 784, duration: 0.12 },  // G5
  { freq: 659, duration: 0.12 },  // E5
  { freq: 587, duration: 0.12 },  // D5
  { freq: 523, duration: 0.12 },  // C5
  
  // Финальная нота
  { freq: 880, duration: 0.25 },   // A5
];

// Воспроизвести одну ноту
const playNote = (frequency, duration, startTime) => {
  if (!audioContext || frequency === 0) {
    // Пауза - ничего не делаем
    return;
  }

  try {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    
    osc.type = 'square';
    osc.frequency.value = frequency;
    
    // Огибающая для плавного начала и конца
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(0.7, startTime + 0.02); // Attack
    gain.gain.linearRampToValueAtTime(0.5, startTime + duration - 0.05); // Decay
    gain.gain.linearRampToValueAtTime(0, startTime + duration); // Release
    
    osc.connect(gain);
    gain.connect(masterGain);
    
    osc.start(startTime);
    osc.stop(startTime + duration);
  } catch (e) {
    console.error('❌ Ошибка при воспроизведении ноты:', e);
  }
};

// Scheduler - запускает ноты в нужное время
const scheduler = () => {
  // Расписываем все ноты которые нужно запустить ближайшие 100ms
  while (nextNoteTime < audioContext.currentTime + scheduleAheadTime) {
    if (!isAlarmPlaying) {
      return; // Останавливаем если тревога выключена
    }

    const note = ALARM_MELODY[noteIndex];
    playNote(note.freq, note.duration, nextNoteTime);
    
    nextNoteTime += note.duration;
    noteIndex = (noteIndex + 1) % ALARM_MELODY.length; // Циклический переход
  }
};

// Запустить циклическую тревогу
export const startContinuousAlarm = () => {
  if (!initAudioContext()) {
    return;
  }

  if (isAlarmPlaying) {
    return;
  }

  isAlarmPlaying = true;
  nextNoteTime = audioContext.currentTime;
  noteIndex = 0;

  // Запускаем main scheduler loop
  const scheduleLoop = () => {
    scheduler();
    
    if (isAlarmPlaying) {
      // Расписываем следующий вызов через 25ms
      scheduleLoopId = setTimeout(scheduleLoop, 25);
    }
  };

  scheduleLoop();
  window.alarmStatusDebug = { isAlarmPlaying, noteIndex, nextNoteTime };
};

// Остановить циклическую тревогу
export const stopContinuousAlarm = () => {
  isAlarmPlaying = false;
  if (scheduleLoopId) {
    clearTimeout(scheduleLoopId);
    scheduleLoopId = null;
  }
  console.log('🛑 Циклическая тревога остановлена');
  window.alarmStatusDebug = { isAlarmPlaying };
};

// Простой звук при клике (для тестов)
export const playAlarmSound = () => {
  if (!initAudioContext()) {
    return;
  }

  const now = audioContext.currentTime;
  ALARM_MELODY.forEach((note, index) => {
    let currentTime = now + index * 0.2;
    ALARM_MELODY.slice(0, index + 1).forEach((n) => {
      playNote(n.freq, n.duration, currentTime);
      currentTime += n.duration;
    });
  });
};
