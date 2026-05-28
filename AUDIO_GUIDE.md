# Документация по звуковой тревоге

## Описание

Система интерфейса оператора включает встроенную звуковую тревогу, которая автоматически воспроизводится при переходе в состояние NOT OK (ошибка детектирования).

## Как работает

- При получении сообщения со статусом `NOT OK` система воспроизводит пищащий звук частотой 800 Hz
- Звук продолжается 0.5 секунды с плавным затуханием
- Громкость установлена на 0.3 (30% от максимума) для удобного восприятия

## Технология

Используется **Web Audio API** - встроенный в браузер инструмент для синтеза и обработки звука.

## Как настроить звук

### Изменить частоту
В файле `frontend/src/App.jsx` найдите строку:
```javascript
oscillator.frequency.value = 800; // Частота в Герцах
```

Примеры:
- 440 Hz - музыкальная нота A4
- 600 Hz - более низкий звук
- 1000 Hz - более высокий звук

### Изменить громкость
Найдите строку:
```javascript
gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
```

Значение от 0 (без звука) до 1 (максимально громко). Примеры:
- 0.1 - очень тихий
- 0.3 - средний (текущий)
- 0.7 - громкий
- 1.0 - максимально громко

### Изменить длительность
Найдите строку:
```javascript
oscillator.stop(audioContext.currentTime + 0.5); // 0.5 секунды
```

Значение в секундах. Примеры:
- 0.2 - короткий сигнал (200мс)
- 0.5 - средний сигнал (текущий, 500мс)
- 1.0 - длинный сигнал (1 секунда)

### Изменить тип волны
Найдите строку:
```javascript
oscillator.type = 'sine'; // Синусоидальная волна
```

Доступные типы:
- `'sine'` - гладкий волнообразный звук (текущий)
- `'square'` - резкий "электронный" звук
- `'sawtooth'` - пилообразный звук
- `'triangle'` - треугольный звук

## Примеры кастомизации

### Пример 1: Более громкий и резкий сигнал
```javascript
const playAlarmSound = () => {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  oscillator.frequency.value = 1200; // Более высокий звук
  oscillator.type = 'square'; // Резкий звук

  gainNode.gain.setValueAtTime(0.7, audioContext.currentTime); // Громче
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + 0.3); // Короче
};
```

### Пример 2: Мягкий долгий сигнал
```javascript
const playAlarmSound = () => {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  oscillator.frequency.value = 400; // Низкий звук
  oscillator.type = 'sine'; // Мягкий звук

  gainNode.gain.setValueAtTime(0.2, audioContext.currentTime); // Тихо
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1.5);

  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + 1.5); // Долгий
};
```

## Браузерная совместимость

Web Audio API поддерживается:
- Chrome 14+
- Firefox 25+
- Safari 6+
- Edge 12+
- Opera 15+

## Отключение звука

Если нужно отключить звуковую тревогу, закомментируйте вызов:

В `frontend/src/App.jsx` найдите:
```javascript
if (newStatus && newStatus.status === 'NOT OK' && (!lastStatus || lastStatus.status !== 'NOT OK')) {
  playAlarmSound();
}
```

И закомментируйте:
```javascript
if (newStatus && newStatus.status === 'NOT OK' && (!lastStatus || lastStatus.status !== 'NOT OK')) {
  // playAlarmSound(); // Звук отключен
}
```
