/**
 * ЗВУК УВЕДОМЛЕНИЯ ДЛЯ ЭКРАНА СОТРУДНИКОВ «КОНДИТОРИИ»
 * ------------------------------------------------------------
 * Приятный «динь-дон» синтезируется через Web Audio API:
 * внешние mp3-файлы не нужны. Первый вызов должен произойти
 * после действия пользователя (нажатия кнопки) — так браузеры
 * разрешают запуск звука.
 */

let audioContext = null;

function getContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    throw new Error("Ваш браузер не поддерживает Web Audio API.");
  }
  if (!audioContext) audioContext = new AudioCtx();
  return audioContext;
}

/**
 * «Разбудить» аудиоконтекст после клика пользователя.
 * Возвращает Promise, который завершится, когда звук готов.
 */
export async function unlockAudio() {
  const ctx = getContext();
  if (ctx.state === "suspended") {
    await ctx.resume();
  }
  // Короткий беззвучный импульс помогает некоторым браузерам
  // разблокировать вывод звука после жеста пользователя.
  const buffer = ctx.createBuffer(1, 1, 22050);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start(0);
  return ctx;
}

/** Один «удар» колокольчика из нескольких затухающих обертонов. */
function strikeBell(ctx, master, frequency, startTime, duration, volume) {
  // Негармонические обертоны дают мягкий стеклянно-колокольчиковый тембр.
  const partials = [
    { ratio: 1, gain: 1, decay: 1 },
    { ratio: 2.0, gain: 0.34, decay: 0.62 },
    { ratio: 2.76, gain: 0.16, decay: 0.42 },
    { ratio: 5.4, gain: 0.07, decay: 0.24 },
  ];

  partials.forEach((partial) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(frequency * partial.ratio, startTime);

    const peak = volume * partial.gain;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peak, startTime + 0.014);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      startTime + duration * partial.decay
    );

    osc.connect(gain);
    gain.connect(master);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.08);
  });
}

/**
 * Проиграть звонок колокольчика.
 * @param {{repeat?: number, volume?: number}} options
 *   repeat — сколько раз повторить «динь-дон» (по умолчанию 2)
 *   volume — общая громкость 0..1 (по умолчанию 0.5)
 */
export async function playBell({ repeat = 2, volume = 0.5 } = {}) {
  const ctx = await unlockAudio();
  const now = ctx.currentTime + 0.04;

  // Компрессор бережно ограничивает пики, чтобы звонок не «резал» слух.
  const master = ctx.createGain();
  master.gain.value = Math.max(0.05, Math.min(1, volume)) * 0.38;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 18;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.25;
  master.connect(compressor);
  compressor.connect(ctx.destination);

  // E6 → C6: мягкий двухтональный «динь-дон».
  const notes = [
    { frequency: 1318.51, offset: 0, duration: 1.5 },
    { frequency: 1046.5, offset: 0.32, duration: 1.9 },
  ];
  const gap = 2.5; // пауза между повторами

  for (let i = 0; i < Math.max(1, repeat); i += 1) {
    const cycleStart = now + i * gap;
    notes.forEach((note) => {
      strikeBell(
        ctx,
        master,
        note.frequency,
        cycleStart + note.offset,
        note.duration,
        0.9
      );
    });
  }

  // Убираем мастер-узел после окончания последнего повтора.
  const totalDuration = (Math.max(1, repeat) - 1) * gap + 2.6;
  window.setTimeout(() => {
    try {
      master.disconnect();
      compressor.disconnect();
    } catch {
      /* узел уже отключён — ничего страшного */
    }
  }, totalDuration * 1000);
}
