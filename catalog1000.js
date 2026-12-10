(() => {
  const PALETTES = [
    { name: 'Rainbow', accent: '#00e5ff', color: '#ff2e63' },
    { name: 'Sunny', accent: '#ffd166', color: '#f97316' },
    { name: 'Forest', accent: '#06d6a0', color: '#0ea5e9' },
    { name: 'Galaxy', accent: '#a855f7', color: '#ec4899' },
    { name: 'Berry', accent: '#ff2e63', color: '#ffd166' },
    { name: 'Ocean', accent: '#38bdf8', color: '#e2e8f0' },
    { name: 'Dino', accent: '#84cc16', color: '#22d3ee' },
    { name: 'Star', accent: '#818cf8', color: '#f43f5e' },
    { name: 'Coral', accent: '#fb923c', color: '#ef4444' },
    { name: 'Mint', accent: '#2dd4bf', color: '#facc15' },
  ];

  const AGE_MODES = [
    { label: 'Ages 5-7', speed: 0.78, extra: 'Kid-friendly starter pace' },
    { label: 'Ages 7-9', speed: 0.95, extra: 'Balanced learning & fun' },
    { label: 'Ages 9-12', speed: 1.15, extra: 'Fast challenge for juniors' },
    { label: 'Explorer', speed: 0.88, extra: 'Discovery mode' },
    { label: 'Champion', speed: 1.25, extra: 'Pro kid-champion pace' },
  ];

  // 24 archetypes across 12 categories -> 50 variants each = 1,200 games!
  const ARCHETYPES = [
    { engine: 'apex', cat: 'Racing', icon: '🏎️', base: 'KartDrift', desc: 'Endless highway racing with hurdles, coins & mouse steering.' },
    { engine: 'counting', cat: 'Math', icon: '🐼', base: 'CountSafari', desc: 'Count cute animals & stars to build number skills.' },
    { engine: 'math', cat: 'Math', icon: '➗', base: 'MathBlitz', desc: 'Fun addition, subtraction & multiplication sprint.' },
    { engine: 'spelling', cat: 'Words', icon: '🐝', base: 'SpellBee', desc: 'Fill the missing letter with emoji picture clues.' },
    { engine: 'science', cat: 'Science', icon: '🪐', base: 'SciQuest', desc: 'Explore planets, animals, nature & human body trivia.' },
    { engine: 'geography', cat: 'Geography', icon: '🌍', base: 'FlagQuest', desc: 'Match world flags to their countries.' },
    { engine: 'shapes', cat: 'Logic', icon: '🔺', base: 'PatternLab', desc: 'Complete colorful visual & number patterns.' },
    { engine: 'g2048', cat: 'Logic', icon: '🔢', base: 'Merge2048', desc: 'Slide & double matching numbers to 2048.' },
    { engine: 'memory', cat: 'Logic', icon: '🧠', base: 'MemMatrix', desc: 'Watch and repeat the glowing neon pad sequence.' },
    { engine: 'mines', cat: 'Logic', icon: '💣', base: 'MineGrid', desc: 'Use number clues to clear safe tiles.' },
    { engine: 'snake', cat: 'Arcade', icon: '🐍', base: 'Viper', desc: 'Eat glowing orbs and grow longer.' },
    { engine: 'bricks', cat: 'Arcade', icon: '🧱', base: 'Breakout', desc: 'Smash colorful neon bricks with your paddle.' },
    { engine: 'pong', cat: 'Sports', icon: '🏓', base: 'Pong', desc: 'High-speed neon rally against smart AI.' },
    { engine: 'invaders', cat: 'Shooter', icon: '👾', base: 'SpaceZap', desc: 'Blast descending alien waves with auto-laser.' },
    { engine: 'sniper', cat: 'Shooter', icon: '🎯', base: 'TargetPop', desc: 'Click shrinking neon targets before they vanish.' },
    { engine: 'turret', cat: 'Shooter', icon: '🛸', base: 'StarTurret', desc: 'Defend the center core from 360° waves.' },
    { engine: 'flappy', cat: 'Action', icon: '🚀', base: 'Jetpack', desc: 'Fly through glowing gates with your jetpack.' },
    { engine: 'meteor', cat: 'Action', icon: '☄️', base: 'Meteor', desc: 'Mouse-dodge asteroid storms & grab star cores.' },
    { engine: 'jumper', cat: 'Action', icon: '🦘', base: 'SkyJump', desc: 'Bounce higher across spring boost platforms.' },
    { engine: 'gravity', cat: 'Action', icon: '🔄', base: 'GravFlip', desc: 'Flip gravity to dodge floor & ceiling obstacles.' },
    { engine: 'wave', cat: 'Action', icon: '〰️', base: 'WaveRider', desc: 'Hold to climb, release to dive through caverns.' },
    { engine: 'catcher', cat: 'Reflex', icon: '🧺', base: 'StarCatch', desc: 'Catch falling stars and dodge bombs.' },
    { engine: 'whack', cat: 'Reflex', icon: '🤖', base: 'BotBash', desc: 'Click friendly bots, avoid bombs!' },
    { engine: 'color', cat: 'Reflex', icon: '🎨', base: 'ColorMatch', desc: 'Match the ink color, not the word!' },
    { engine: 'rhythm', cat: 'Rhythm', icon: '🎹', base: 'BeatTiles', desc: 'Tap 4-lane falling music tiles on beat.' },
  ];

  const EDITION_TAGS = ['I', 'II', 'III', 'Jr', 'Plus'];

  const catalog = [
    {
      id: 'apex',
      num: 1,
      cat: 'Racing',
      icon: '🏎️',
      title: 'APEX RUNNER',
      desc: 'Endless highway car racing with hurdles, rewards, Nitro, Garage & hyper-realistic mouse steering.',
      engine: 'apex',
      cfg: {},
    },
  ];

  // Generate 1,249 more -> 1,250 total games (50 per archetype, >= 50 in every category!)
  let idx = 0;
  while (catalog.length < 1250) {
    const arch = ARCHETYPES[idx % ARCHETYPES.length];
    const pal = PALETTES[Math.floor(idx / ARCHETYPES.length) % PALETTES.length];
    const mode = AGE_MODES[Math.floor(idx / (ARCHETYPES.length * PALETTES.length)) % AGE_MODES.length];
    const ed = EDITION_TAGS[Math.floor(idx / (ARCHETYPES.length * PALETTES.length * AGE_MODES.length)) % EDITION_TAGS.length];

    const num = catalog.length + 1;
    const title = `${pal.name.toUpperCase()} ${arch.base.toUpperCase()} (${mode.label.toUpperCase()}) ${ed}`;
    const wrap = arch.engine === 'snake' && num % 2 === 0;

    catalog.push({
      id: `g${String(num).padStart(4, '0')}`,
      num,
      cat: arch.cat,
      icon: arch.icon,
      title,
      desc: `${arch.desc} (${mode.extra}${wrap ? ', wrap-around walls' : ''})`,
      engine: arch.engine,
      cfg: {
        accent: pal.accent,
        color: pal.color,
        speed: arch.engine === 'snake' ? 0.12 / mode.speed : mode.speed,
        wrap,
        pw: mode.speed > 1.1 ? 88 : 108,
        gap: mode.speed > 1.1 ? 144 : 168,
        grid: arch.engine === 'mines' ? (num % 2 === 0 ? 7 : 6) : 20,
        mines: num % 2 === 0 ? 8 : 5,
      },
    });
    idx++;
  }

  window.GAME_CATALOG = catalog;
})();
