// All sound is synthesised with WebAudio: no audio files are shipped.
// Whistle, boot-on-ball thump and a crowd that swells after a goal.

export function makeSoundBoard() {
  const board = {
    context: null,
    crowdGain: null,
    crowdLevel: 0.02,
    muted: false,
    ensure() {
      if (board.context) return board.context;
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        board.context = new AudioContext();
        const bufferSize = board.context.sampleRate * 2;
        const buffer = board.context.createBuffer(1, bufferSize, board.context.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const noise = board.context.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;
        const filter = board.context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 480;
        filter.Q.value = 0.4;
        board.crowdGain = board.context.createGain();
        board.crowdGain.gain.value = board.crowdLevel;
        noise.connect(filter);
        filter.connect(board.crowdGain);
        board.crowdGain.connect(board.context.destination);
        noise.start();
      } catch (err) {
        board.context = null;
      }
      return board.context;
    },
    setCrowd(level, rampSeconds) {
      board.ensure();
      if (!board.context || !board.crowdGain) return;
      board.crowdLevel = level;
      board.crowdGain.gain.linearRampToValueAtTime(
        board.muted ? 0 : level,
        board.context.currentTime + (rampSeconds || 0.4),
      );
    },
    cheer() {
      board.setCrowd(0.16, 0.15);
      window.setTimeout(() => board.setCrowd(0.035, 2.2), 2600);
    },
    groan() {
      board.setCrowd(0.07, 0.1);
      window.setTimeout(() => board.setCrowd(0.03, 1.2), 900);
    },
    thump(power) {
      const ctx = board.ensure();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(Math.min(0.5, 0.12 + power / 2400), ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    },
    whistle(blasts) {
      const ctx = board.ensure();
      if (!ctx) return;
      const count = blasts || 1;
      for (let i = 0; i < count; i++) {
        const start = ctx.currentTime + i * 0.28;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(2350, start);
        osc.frequency.setValueAtTime(2650, start + 0.09);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.08, start + 0.03);
        gain.gain.setValueAtTime(0.08, start + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.26);
      }
    },
  };
  return board;
}
