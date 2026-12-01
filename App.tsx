// tslint:disable
/* eslint-disable */
import {
  Activity,
  ArrowLeft,
  Clock,
  HelpCircle,
  Home,
  Info,
  Menu,
  Play,
  RotateCw,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  BEST_SCORE_STORAGE_KEY,
  getConfig,
  PLAYER_NAME_STORAGE_KEY,
} from './constants';
import {
  EcoBotTopic,
  getEcoBotReply,
  Lang,
  MISSIONS,
  MissionDef,
  SAMPLE_SMART_BINS,
  SmartBinTelemetry,
} from './missionsData';
import {
  tvPrepareCanvas,
  useTvBackHandshake,
  useTvBackKey,
  useTvFocusRover,
  useTvFocusWatchdog,
  useTvKeyDown,
} from './tv';
import {
  clamp,
  createFixedStepper,
  gameAudio,
  GameState,
  MenuOverlay,
  useAssets,
  useInput,
  useIsMobile,
} from './utils/helper';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

const ASSETS_MANIFEST: Record<string, string> = {
  smart_bin_qr: 'assets/images/smart_bin_qr.png',
  eco_bot_mascot: 'assets/images/eco_bot_mascot.png',
  pixel_trophy: 'assets/images/pixel_trophy.png',
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface PixelStar {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
  color: string;
}

interface WorldSimulation {
  stars: PixelStar[];
  gridPulse: number;
  shakeTimer: number;
  particles: Particle[];
  floatingTexts: FloatingText[];
  confettiTimer: number;
}

function createPixelStars(width: number, height: number): PixelStar[] {
  const palette = ['#10b981', '#22d3ee', '#f59e0b', '#64748b'];
  const stars: PixelStar[] = [];
  for (let i = 0; i < 42; i++) {
    stars.push({
      x: ((i * 197 + 53) % (width - 40)) + 20,
      y: ((i * 131 + 29) % (height - 40)) + 20,
      size: i % 5 === 0 ? 4 : 2,
      phase: i * 0.7,
      speed: 1.2 + (i % 4) * 0.45,
      color: palette[i % palette.length],
    });
  }
  return stars;
}

type MissionOutcome = 'correct' | 'wrong' | null;

interface RunSummary {
  correct: number;
  wrong: number;
  missed: number;
}

function formatStopwatch(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function loadSavedBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score: number) {
  try {
    window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(score));
  } catch {
    // Ignore storage errors
  }
}

function loadSavedPlayerName(): string {
  try {
    return window.localStorage.getItem(PLAYER_NAME_STORAGE_KEY) || 'Ranger';
  } catch {
    return 'Ranger';
  }
}

function savePlayerName(name: string) {
  try {
    window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, name);
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepperRef = useRef<ReturnType<typeof createFixedStepper>>();

  // --- PLAYGROUND SDK INTEGRATION ---
  const {sdk, isReady} = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');

  // --- ASSETS ---
  const {isReady: assetsReady} = useAssets(ASSETS_MANIFEST);
  const isMobile = useIsMobile();

  const canvasWidth = getConfig('baseCanvasWidth') as number;
  const canvasHeight = getConfig('baseCanvasHeight') as number;
  const totalMissions = getConfig('totalMissions') as number;
  const victoryThreshold = getConfig('victoryScoreThreshold') as number;

  if (!stepperRef.current) {
    const stepMs = getConfig('stepMs') as number;
    const maxSubSteps = getConfig('maxSubSteps') as number;
    stepperRef.current = createFixedStepper(stepMs, maxSubSteps);
  }

  // --- BILINGUAL & PLAYER PROFILE STATE ---
  const [lang, setLang] = useState<Lang>('en');
  const [playerName, setPlayerName] = useState<string>(loadSavedPlayerName);
  const [bestScore, setBestScore] = useState<number>(loadSavedBestScore);

  // --- AUDIO STATE (SFX only, zero BGM) ---
  const [isSfxMuted, setIsSfxMuted] = useState(false);

  // --- OVERLAY / DRAWER STATE (Kept independent of gameState.status) ---
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [isEcoBotOpen, setIsEcoBotOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [ecoBotTopic, setEcoBotTopic] = useState<EcoBotTopic>('hint');
  const [selectedSampleBinIdx, setSelectedSampleBinIdx] = useState(0);

  // --- MISSION DECISION & FEEDBACK STATE ---
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [highlightedChoice, setHighlightedChoice] = useState<number>(0);
  const [missionOutcome, setMissionOutcome] = useState<MissionOutcome>(null);
  const [missionElapsedSec, setMissionElapsedSec] = useState<number>(0);
  const [runSummary, setRunSummary] = useState<RunSummary>({
    correct: 0,
    wrong: 0,
    missed: 0,
  });

  // Mutable simulation refs (never cause 60fps React re-renders)
  const runElapsedRef = useRef<number>(0);
  const missionElapsedRef = useRef<number>(0);
  const levelStartElapsedRef = useRef<number>(0);
  const lastRunSecRef = useRef<number>(0);
  const lastMissionSecRef = useRef<number>(0);
  const missionLockedRef = useRef<boolean>(false);
  const feedbackTimerRef = useRef<number>(0);
  const runSummaryRef = useRef<RunSummary>({correct: 0, wrong: 0, missed: 0});

  const worldRef = useRef<WorldSimulation>({
    stars: createPixelStars(canvasWidth, canvasHeight),
    gridPulse: 0,
    shakeTimer: 0,
    particles: [],
    floatingTexts: [],
    confettiTimer: 0,
  });

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      assetsReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const startLevel = clamp(initialLevel, 1, totalMissions);
  const startScore = initialScore;

  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
    timer: 0,
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const isAnyModalOpen =
    isGameMenuOpen || isHowToPlayOpen || isEcoBotOpen || isQrOpen;
  const isPausedByOverlay = isAnyModalOpen;

  // Apply configured initial SFX volume once
  useEffect(() => {
    gameAudio.setVolume(getConfig('defaultSfxVolume') as number);
  }, []);

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
      levelStartElapsedRef.current = runElapsedRef.current;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (gameState.status === 'VICTORY') {
      runWonRef.current = true;
    }
  }, [gameState.status]);

  // --- AUDIO STINGERS TIED TO TERMINAL STATES ---
  useEffect(() => {
    if (gameState.status === 'VICTORY') {
      gameAudio.playVictoryFanfare();
    } else if (gameState.status === 'GAME_OVER') {
      gameAudio.playDefeatMotif();
    }
  }, [gameState.status]);

  // Update best score whenever a run ends
  useEffect(() => {
    if (gameState.status === 'VICTORY' || gameState.status === 'GAME_OVER') {
      setBestScore((prev) => {
        const next = Math.max(prev, gameState.score);
        if (next > prev) saveBestScore(next);
        return next;
      });
    }
  }, [gameState.status, gameState.score]);

  // Keep Playground SDK informed when paused by Game Menu
  useEffect(() => {
    if (gameState.status === 'PLAYING' && sdk?.pauseStateChanged) {
      sdk.pauseStateChanged(isGameMenuOpen);
    }
  }, [isGameMenuOpen, gameState.status, sdk]);

  useInput(canvasRef, true, {
    width: canvasWidth,
    height: canvasHeight,
  });

  const spawnBurst = useCallback(
    (x: number, y: number, colors: string[], count: number) => {
      const particles = worldRef.current.particles;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const speed = 90 + Math.random() * 210;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 90,
          size: 5 + Math.floor(Math.random() * 5),
          color: colors[i % colors.length],
          life: 0.7 + Math.random() * 0.5,
          maxLife: 1.2,
          gravity: 340,
        });
      }
    },
    [],
  );

  const spawnFloatingText = useCallback(
    (x: number, y: number, text: string, color: string) => {
      worldRef.current.floatingTexts.push({
        x,
        y,
        vy: -55,
        text,
        color,
        life: 1.4,
        maxLife: 1.4,
      });
    },
    [],
  );

  const resetMissionVisuals = useCallback(() => {
    missionElapsedRef.current = 0;
    lastMissionSecRef.current = 0;
    setMissionElapsedSec(0);
    missionLockedRef.current = false;
    feedbackTimerRef.current = 0;
    setSelectedChoice(null);
    setHighlightedChoice(0);
    setMissionOutcome(null);
  }, []);

  // --- CORE GAME RUN CONTROLLER ---
  const startRun = useCallback(
    (level: number, score: number) => {
      const clampedLevel = clamp(level, 1, totalMissions);
      const cleanName = playerName.trim() || 'Ranger';
      setPlayerName(cleanName);
      savePlayerName(cleanName);

      levelStartScoreRef.current = score;
      prevLevelRef.current = clampedLevel;
      runWonRef.current = false;

      if (clampedLevel === 1) {
        const freshStats = {correct: 0, wrong: 0, missed: 0};
        runSummaryRef.current = freshStats;
        setRunSummary(freshStats);
        runElapsedRef.current = 0;
        levelStartElapsedRef.current = 0;
      } else {
        runElapsedRef.current = levelStartElapsedRef.current;
      }
      const initialWholeRun = Math.floor(runElapsedRef.current);
      lastRunSecRef.current = initialWholeRun;

      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      setIsEcoBotOpen(false);
      setIsQrOpen(false);

      resetMissionVisuals();

      const w = worldRef.current;
      w.particles = [];
      w.floatingTexts = [];
      w.shakeTimer = 0;

      setGameState({
        status: 'PLAYING',
        level: clampedLevel,
        score,
        timer: initialWholeRun,
      });

      gameAudio.resume();
      gameAudio.playConfirmSelect();

      if (sdk) {
        sdk.startGame();
      }
    },
    [playerName, resetMissionVisuals, sdk, totalMissions],
  );

  const initGame = useCallback(() => {
    if (persistenceEnabled && !runWonRef.current) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(1, 0);
    }
  }, [startRun, persistenceEnabled]);

  const resetGame = useCallback(() => {
    startRun(1, 0);
  }, [startRun]);

  const returnToHome = useCallback(() => {
    gameAudio.playCrispClick();
    setIsGameMenuOpen(false);
    setIsHowToPlayOpen(false);
    setIsEcoBotOpen(false);
    setIsQrOpen(false);
    runElapsedRef.current = 0;
    levelStartElapsedRef.current = 0;
    lastRunSecRef.current = 0;
    resetMissionVisuals();
    setGameState({
      status: 'START',
      score: 0,
      level: 1,
      timer: 0,
    });
  }, [resetMissionVisuals]);

  // --- PLAYGROUND SDK SCORE & LIFECYCLE REPORTING ---
  usePlaygroundGameLifecycle(gameState, sdk);

  // Auto-start when ?autoplay is in URL
  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      assetsReady &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      initGame();
    }
  }, [assetsReady, initGame]);

  const activeMissionIndex = clamp(
    gameState.level - 1,
    0,
    MISSIONS.length - 1,
  );
  const activeMission: MissionDef = MISSIONS[activeMissionIndex];
  const pointsPerMission = getConfig('pointsPerMission') as number;

  const advanceAfterMission = useCallback(() => {
    const current = gameStateRef.current;
    if (current.status !== 'PLAYING') return;

    const totalSec = Math.floor(runElapsedRef.current);
    if (current.level >= totalMissions) {
      const won = current.score >= victoryThreshold;
      setGameState((prev) => ({
        ...prev,
        status: won ? 'VICTORY' : 'GAME_OVER',
        timer: totalSec,
      }));
      return;
    }

    const nextLevel = current.level + 1;
    resetMissionVisuals();
    setGameState((prev) => ({
      ...prev,
      level: nextLevel,
      timer: totalSec,
    }));
  }, [resetMissionVisuals, totalMissions, victoryThreshold]);

  const submitAnswer = useCallback(
    (choiceIdx: number) => {
      if (
        gameStateRef.current.status !== 'PLAYING' ||
        missionLockedRef.current ||
        isAnyModalOpen
      ) {
        return;
      }

      const idx = clamp(choiceIdx, 0, 3);
      missionLockedRef.current = true;
      feedbackTimerRef.current = getConfig('feedbackDisplaySec') as number;
      setSelectedChoice(idx);
      setHighlightedChoice(idx);

      const mission =
        MISSIONS[clamp(gameStateRef.current.level - 1, 0, MISSIONS.length - 1)];
      const isCorrect = idx === mission.correctIndex;
      const pts = isCorrect ? pointsPerMission : 0;

      const w = worldRef.current;
      const burstY = canvasHeight * 0.72;
      const leftBurstX = canvasWidth * 0.2;
      const rightBurstX = canvasWidth * 0.8;

      if (isCorrect) {
        setMissionOutcome('correct');
        const nextStats = {
          ...runSummaryRef.current,
          correct: runSummaryRef.current.correct + 1,
        };
        runSummaryRef.current = nextStats;
        setRunSummary(nextStats);

        setGameState((prev) => ({
          ...prev,
          score: prev.score + pts,
        }));

        spawnBurst(
          leftBurstX,
          burstY,
          ['#10b981', '#34d399', '#facc15', '#22d3ee'],
          18,
        );
        spawnBurst(
          rightBurstX,
          burstY,
          ['#10b981', '#34d399', '#facc15', '#22d3ee'],
          18,
        );
        spawnFloatingText(
          canvasWidth * 0.5,
          canvasHeight * 0.84,
          `+${pts} PTS`,
          '#34d399',
        );

        gameAudio.playCoinPickup();
      } else {
        setMissionOutcome('wrong');
        const nextStats = {
          ...runSummaryRef.current,
          wrong: runSummaryRef.current.wrong + 1,
        };
        runSummaryRef.current = nextStats;
        setRunSummary(nextStats);

        w.shakeTimer = 0.24;
        spawnBurst(
          canvasWidth * 0.5,
          burstY,
          ['#f59e0b', '#ef4444', '#fb923c'],
          16,
        );
        spawnFloatingText(
          canvasWidth * 0.5,
          canvasHeight * 0.84,
          '0 PTS',
          '#fb923c',
        );

        gameAudio.playErrorBuzz();
      }
    },
    [
      canvasHeight,
      canvasWidth,
      isAnyModalOpen,
      pointsPerMission,
      spawnBurst,
      spawnFloatingText,
    ],
  );

  // --- TV / KEYBOARD / GAMEPAD NAVIGATION ---
  const tvCanHandleBack = gameState.status !== 'START' || isAnyModalOpen;
  useTvBackHandshake(tvCanHandleBack);

  useTvBackKey(() => {
    if (isHowToPlayOpen) {
      gameAudio.playCrispClick();
      setIsHowToPlayOpen(false);
      return true;
    }
    if (isEcoBotOpen) {
      gameAudio.playCrispClick();
      setIsEcoBotOpen(false);
      return true;
    }
    if (isQrOpen) {
      gameAudio.playCrispClick();
      setIsQrOpen(false);
      return true;
    }
    if (isGameMenuOpen) {
      gameAudio.playCrispClick();
      setIsGameMenuOpen(false);
      return true;
    }
    if (gameStateRef.current.status === 'PLAYING') {
      gameAudio.playCrispClick();
      setIsGameMenuOpen(true);
      return true;
    }
    if (
      gameStateRef.current.status === 'GAME_OVER' ||
      gameStateRef.current.status === 'VICTORY'
    ) {
      returnToHome();
      return true;
    }
    exitChat({}).catch(() => {});
    return false;
  });

  useTvFocusRover(
    isAnyModalOpen ||
      gameState.status !== 'PLAYING' ||
      (gameState.status === 'PLAYING' && !isAnyModalOpen),
  );
  useTvFocusWatchdog(
    isAnyModalOpen || gameState.status !== 'START',
    isHowToPlayOpen
      ? 'howto-close'
      : isEcoBotOpen
        ? 'ecobot-close'
        : isQrOpen
          ? 'qr-close'
          : isGameMenuOpen
            ? 'menu-resume'
            : undefined,
  );

  // Mission keyboard shortcuts: 1-4, E (Eco Bot), Q (QR Scanner)
  useTvKeyDown((e) => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
    ) {
      return;
    }

    if (e.key === 'e' || e.key === 'E') {
      if (
        gameStateRef.current.status === 'PLAYING' &&
        !isGameMenuOpen &&
        !isHowToPlayOpen
      ) {
        e.preventDefault();
        gameAudio.playPowerupChime();
        setIsQrOpen(false);
        setEcoBotTopic('hint');
        setIsEcoBotOpen((prev) => !prev);
      }
      return;
    }

    if (e.key === 'q' || e.key === 'Q') {
      if (
        gameStateRef.current.status === 'PLAYING' &&
        !isGameMenuOpen &&
        !isHowToPlayOpen
      ) {
        e.preventDefault();
        gameAudio.playPowerupChime();
        setIsEcoBotOpen(false);
        setIsQrOpen((prev) => !prev);
      }
      return;
    }

    if (
      gameStateRef.current.status === 'PLAYING' &&
      !isAnyModalOpen &&
      !missionLockedRef.current
    ) {
      if (['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        submitAnswer(Number(e.key) - 1);
      }
    }
  });

  // --- SIMULATION UPDATE (60Hz fixed step, zero React state spam) ---
  const update = (dt: number) => {
    const w = worldRef.current;
    const status = gameStateRef.current.status;
    const paused = status === 'PLAYING' && isPausedByOverlay;

    if (!paused) {
      w.gridPulse += dt * 1.4;
      for (const star of w.stars) {
        star.phase += dt * star.speed;
      }

      // Particles
      for (let i = w.particles.length - 1; i >= 0; i--) {
        const p = w.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.life -= dt;
        if (p.life <= 0) {
          w.particles.splice(i, 1);
        }
      }

      // Floating texts
      for (let i = w.floatingTexts.length - 1; i >= 0; i--) {
        const ft = w.floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= dt;
        if (ft.life <= 0) {
          w.floatingTexts.splice(i, 1);
        }
      }

      // Camera shake
      if (w.shakeTimer > 0) {
        w.shakeTimer = Math.max(0, w.shakeTimer - dt);
      }

      // Victory Confetti Shower
      if (status === 'VICTORY') {
        w.confettiTimer -= dt;
        if (w.confettiTimer <= 0) {
          w.confettiTimer = 0.22;
          spawnBurst(
            180 + Math.random() * (canvasWidth - 360),
            90 + Math.random() * 90,
            ['#10b981', '#facc15', '#22d3ee', '#f472b6', '#ffffff'],
            10,
          );
        }
      }
    }

    // Active Mission Stop Clock (counts upward) & Auto-Advance after feedback
    if (status === 'PLAYING' && !paused) {
      if (!missionLockedRef.current) {
        runElapsedRef.current += dt;
        missionElapsedRef.current += dt;

        const wholeRun = Math.floor(runElapsedRef.current);
        if (wholeRun !== lastRunSecRef.current) {
          lastRunSecRef.current = wholeRun;
          setGameState((prev) => ({...prev, timer: wholeRun}));
        }

        const wholeMission = Math.floor(missionElapsedRef.current);
        if (wholeMission !== lastMissionSecRef.current) {
          lastMissionSecRef.current = wholeMission;
          setMissionElapsedSec(wholeMission);
        }
      } else {
        feedbackTimerRef.current -= dt;
        if (feedbackTimerRef.current <= 0) {
          advanceAfterMission();
        }
      }
    }
  };

  // --- CANVAS RENDERER (Clean dark pixel-arcade backdrop, zero truck/man/street clutter) ---
  const draw = (ctx: CanvasRenderingContext2D) => {
    tvPrepareCanvas(ctx, canvasWidth, canvasHeight);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const w = worldRef.current;

    ctx.save();
    if (w.shakeTimer > 0) {
      const mag = 5 * (w.shakeTimer / 0.3);
      ctx.translate(
        (Math.random() - 0.5) * mag * 2,
        (Math.random() - 0.5) * mag * 2,
      );
    }

    // 1. Clean Crisp Dark Pixel-Arcade Backdrop
    const bgColor = (getConfig('backgroundColor') as string) || '#070B14';
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // 2. Subtle Pixel Grid Overlay
    const gridAlpha = 0.035 + 0.015 * Math.sin(w.gridPulse);
    ctx.strokeStyle = `rgba(34, 211, 238, ${gridAlpha.toFixed(3)})`;
    ctx.lineWidth = 1;
    const gridSize = 48;
    ctx.beginPath();
    for (let gx = 0; gx <= canvasWidth; gx += gridSize) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, canvasHeight);
    }
    for (let gy = 0; gy <= canvasHeight; gy += gridSize) {
      ctx.moveTo(0, gy);
      ctx.lineTo(canvasWidth, gy);
    }
    ctx.stroke();

    // 3. Subtle Twinkling Pixel Stars
    for (const star of w.stars) {
      const alpha = 0.14 + 0.24 * (0.5 + 0.5 * Math.sin(star.phase));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = star.color;
      ctx.fillRect(star.x, star.y, star.size, star.size);
      ctx.restore();
    }

    // 4. Celebratory Particles & Floating Score Popups
    for (const p of w.particles) {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
      ctx.restore();
    }

    for (const ft of w.floatingTexts) {
      const alpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  };

  // --- GAME LOOP (Ref-cached, empty dependency array) ---
  const updateRef = useRef(update);
  const drawRef = useRef(draw);
  updateRef.current = update;
  drawRef.current = draw;

  useEffect(() => {
    let raf = 0;
    const loop = (time: number) => {
      stepperRef.current?.(time, (dt) => updateRef.current(dt));
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) drawRef.current(ctx);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const totalElapsedDisplay = formatStopwatch(gameState.timer ?? 0);
  const missionElapsedDisplay = formatStopwatch(missionElapsedSec);

  const inspectedBin: SmartBinTelemetry =
    gameState.status === 'PLAYING'
      ? activeMission.qrTelemetry
      : SAMPLE_SMART_BINS[selectedSampleBinIdx];

  const t = useMemo(
    () => ({
      gameTitle: lang === 'en' ? 'CITY RESCUE RUSH' : 'సిటీ రెస్క్యూ రష్',
      subtitle:
        lang === 'en'
          ? 'Solve 10 city waste dispatch missions with Smart Bin QR, Stop Clock & Eco Bot!'
          : 'స్మార్ట్ బిన్ QR, స్టాప్ క్లాక్ మరియు ఎకో బాట్ సహాయంతో 10 నగర వ్యర్థ మిషన్లను పూర్తి చేయండి!',
      startGame: lang === 'en' ? 'START GAME' : 'ఆట ప్రారంభించండి',
      howToPlay: lang === 'en' ? 'HOW TO PLAY' : 'ఆడే విధానం',
      ecoBot: lang === 'en' ? 'ECO BOT' : 'ఎకో బాట్',
      qrScanner: lang === 'en' ? 'SMART BIN QR' : 'స్మార్ట్ బిన్ QR',
      menu: lang === 'en' ? 'MENU' : 'మెనూ',
      score: lang === 'en' ? 'SCORE' : 'స్కోర్',
      mission: lang === 'en' ? 'MISSION' : 'మిషన్',
      best: lang === 'en' ? 'BEST' : 'గరిష్టం',
      nextMission: lang === 'en' ? 'NEXT ▶' : 'తదుపరి ▶',
      viewResults: lang === 'en' ? 'RESULTS ▶' : 'ఫలితాలు ▶',
    }),
    [lang],
  );

  return (
    <div
      className="fixed inset-0 h-[100dvh] w-full overflow-hidden touch-none flex flex-col bg-[#070B14] text-slate-100 select-none"
      style={{
        fontFamily: "'Space Grotesk', 'Noto Sans Telugu', sans-serif",
      }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Telugu:wght@500;700&family=Press+Start+2P&family=Space+Grotesk:wght@500;700&display=swap');
        .font-pixel {
          font-family: 'Press Start 2P', 'Noto Sans Telugu', monospace;
        }
        .pixel-shadow {
          box-shadow: 0 4px 0 0 #020617;
        }
        .pixel-btn {
          box-shadow: 0 4px 0 0 #020617;
          transition: transform 80ms ease, box-shadow 80ms ease, background-color 120ms ease;
        }
        .pixel-btn:active {
          transform: translateY(2px);
          box-shadow: 0 2px 0 0 #020617;
        }
      `}</style>

      {!assetsReady && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#070B14] text-emerald-400">
          <div className="font-pixel text-xs sm:text-sm animate-pulse">
            LOADING CITY ASSETS...
          </div>
        </div>
      )}

      {/* DEDICATED COMPACT TOP HUD BAR (Rendered ONLY during active gameplay) */}
      {gameState.status === 'PLAYING' && (
        <header className="w-full shrink-0 bg-[#070D19] border-b-2 border-emerald-500/40 px-2 py-1 z-20 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 sm:gap-2 min-w-0 overflow-hidden">
            <div className="hidden sm:flex items-center gap-1 bg-slate-900 border border-emerald-500/50 rounded px-2 py-1">
              <Shield size={13} className="text-emerald-400 shrink-0" />
              <span className="text-xs font-bold text-emerald-300 truncate max-w-[96px]">
                {playerName}
              </span>
            </div>

            <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded px-1.5 sm:px-2 py-1 shrink-0">
              <Activity size={13} className="text-cyan-400 shrink-0" />
              <span className="text-[11px] sm:text-xs font-bold text-cyan-300 tabular-nums">
                {isMobile
                  ? `${gameState.level}/${totalMissions}`
                  : `${t.mission}: ${gameState.level}/${totalMissions}`}
              </span>
            </div>

            <div className="flex items-center gap-1 bg-slate-900 border border-amber-500/50 rounded px-1.5 sm:px-2 py-1 shrink-0">
              <Star size={13} className="text-amber-400 shrink-0" />
              <span className="text-[11px] sm:text-xs font-bold text-amber-300 tabular-nums">
                {gameState.score}/100
              </span>
            </div>

            <div
              aria-label="Stop Clock"
              className="flex items-center gap-1 rounded px-1.5 sm:px-2 py-1 border bg-slate-900 border-cyan-400/50 text-cyan-200 shrink-0">
              <Clock size={13} className="text-cyan-400 shrink-0" />
              <span className="text-[11px] sm:text-xs font-bold tabular-nums text-white">
                {totalElapsedDisplay}
              </span>
            </div>
          </div>

          {/* TOP-RIGHT RESERVED EXCLUSIVELY FOR GAME MENU BUTTON */}
          <button
            type="button"
            data-tv-id="hud-menu"
            onClick={() => {
              gameAudio.playCrispClick();
              setIsEcoBotOpen(false);
              setIsQrOpen(false);
              setIsGameMenuOpen(true);
            }}
            className="min-w-[48px] min-h-[48px] px-2.5 sm:px-3 bg-slate-800 hover:bg-emerald-600 text-white border-2 border-emerald-400/70 rounded font-bold text-xs flex items-center justify-center gap-1.5 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400 shrink-0">
            <Menu size={16} />
            <span className="hidden sm:inline">{t.menu}</span>
          </button>
        </header>
      )}

      {/* MAIN GAMEPLAY STAGE: Responsive Canvas + One-Screen Opaque Mission Card */}
      <main className="flex-1 w-full min-h-0 relative flex items-center justify-center overflow-hidden bg-[#070B14]">
        {assetsReady && (
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              aspectRatio: `${canvasWidth} / ${canvasHeight}`,
            }}
            className="block"
          />
        )}

        {/* ACTIVE MISSION PANEL (Centered & balanced, fits cleanly on one screen) */}
        {gameState.status === 'PLAYING' && assetsReady && (
          <div className="absolute inset-0 pointer-events-none overflow-y-auto touch-auto z-10">
            <div className="min-h-full flex flex-col items-center px-2 sm:px-4 py-2">
              <div className="pointer-events-auto m-auto w-full max-w-3xl bg-[#0F172A] border-2 border-emerald-400 rounded-lg p-2.5 sm:p-4 pixel-shadow">
              {/* Row 1: Mission Header + Stop Clock + Points */}
              <div className="flex items-center justify-between gap-1.5 mb-1 sm:mb-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="bg-emerald-500 text-slate-950 font-bold text-[10px] sm:text-[11px] px-1.5 py-0.5 rounded uppercase shrink-0">
                    {activeMission.tag[lang]}
                  </span>
                  <h2 className="text-xs sm:text-sm font-bold text-amber-300 truncate">
                    {activeMission.title[lang]}
                  </h2>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-300 bg-[#090F1E] border border-emerald-500/40 px-1.5 py-0.5 rounded tabular-nums">
                    <Clock size={11} className="text-emerald-400 shrink-0" />
                    <span>{missionElapsedDisplay}</span>
                  </span>
                  <span className="text-[11px] font-bold text-cyan-300 bg-[#090F1E] border border-cyan-500/40 px-1.5 py-0.5 rounded">
                    +{pointsPerMission} PTS
                  </span>
                </div>
              </div>

              {/* Row 2: Sleek Single-Line QR Telemetry Clue Strip (replaced by Feedback banner once answered) */}
              {missionOutcome === null && (
                <div className="flex items-center justify-between gap-2 bg-[#090F1E] border border-cyan-500/50 rounded px-2 py-1 mb-1.5 sm:mb-2 text-[11px] sm:text-xs">
                  <div className="flex items-center gap-1.5 min-w-0 truncate">
                    <Zap size={12} className="text-cyan-400 shrink-0" />
                    <span className="font-bold text-cyan-300 shrink-0">
                      {activeMission.qrTelemetry.binId}
                    </span>
                    <span className="text-slate-500">|</span>
                    <span
                      className={`font-bold shrink-0 ${
                        activeMission.qrTelemetry.fillPct >= 85
                          ? 'text-red-400'
                          : 'text-emerald-300'
                      }`}>
                      {activeMission.qrTelemetry.fillPct}%
                    </span>
                    <span className="text-slate-500">|</span>
                    <span className="text-amber-300 font-semibold shrink-0">
                      {activeMission.qrTelemetry.weightKg}kg
                    </span>
                    <span className="text-slate-500 hidden xs:inline">|</span>
                    <span className="text-slate-300 truncate">
                      {lang === 'en'
                        ? activeMission.qrTelemetry.wasteTypeEn
                        : activeMission.qrTelemetry.wasteTypeTe}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-cyan-400 shrink-0 hidden sm:inline">
                    {activeMission.qrTelemetry.lastScan}
                  </span>
                </div>
              )}

              {/* Row 3: Opaque High-Contrast Dark Question Box */}
              <div className="bg-[#0B132B] border-2 border-amber-400 rounded-md px-2.5 py-1.5 sm:px-3 sm:py-2 mb-1.5 sm:mb-2">
                <p className="text-xs sm:text-sm text-amber-100 leading-snug font-bold">
                  {activeMission.prompt[lang]}
                </p>
              </div>

              {/* Row 4: 4 Compact Answer Option Cards (Solid Dark Backgrounds) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2.5">
                {activeMission.options[lang].map((optionText, idx) => {
                  const isLocked = missionOutcome !== null;
                  const isSelected = selectedChoice === idx;
                  const isCorrectOpt = idx === activeMission.correctIndex;
                  const isHighlighted = highlightedChoice === idx;

                  let cardClass =
                    'bg-[#111827] hover:bg-[#1E293B] border-slate-600 text-slate-100';
                  if (isLocked) {
                    if (isCorrectOpt) {
                      cardClass =
                        'bg-emerald-950 border-emerald-400 text-emerald-100';
                    } else if (isSelected && !isCorrectOpt) {
                      cardClass = 'bg-red-950 border-red-400 text-red-100';
                    } else {
                      cardClass =
                        'bg-[#0B1120] border-slate-700 text-slate-400';
                    }
                  } else if (isHighlighted) {
                    cardClass =
                      'bg-[#1E293B] hover:bg-[#273549] border-amber-400 text-white ring-2 ring-amber-400/70';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isLocked}
                      data-tv-id={`choice-${idx}`}
                      data-tv-primary={idx === 0 ? '' : undefined}
                      onFocus={() => {
                        if (!isLocked) {
                          setHighlightedChoice(idx);
                        }
                      }}
                      onMouseEnter={() => {
                        if (!isLocked) {
                          setHighlightedChoice(idx);
                          gameAudio.playHoverMicroTone();
                        }
                      }}
                      onClick={() => submitAnswer(idx)}
                      className={`min-h-[48px] w-full text-left px-2.5 py-1.5 rounded border-2 flex items-center gap-2 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400 ${cardClass}`}>
                      <span className="w-6 h-6 rounded bg-[#070D19] border border-slate-500 text-amber-300 font-bold text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-xs sm:text-sm leading-tight font-medium">
                        {optionText}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Row 5: Immediate Solid Feedback Banner + Next Action */}
              {missionOutcome !== null && (
                <div
                  className={`mt-1.5 sm:mt-2 px-2.5 py-1.5 rounded border-2 flex items-center justify-between gap-2 ${
                    missionOutcome === 'correct'
                      ? 'bg-emerald-950 border-emerald-400 text-emerald-100'
                      : 'bg-amber-950 border-amber-400 text-amber-100'
                  }`}>
                  <div className="text-[11px] sm:text-xs font-medium flex-1 min-w-0 leading-snug">
                    <span className="font-bold mr-1">
                      {missionOutcome === 'correct'
                        ? `+${pointsPerMission} PTS!`
                        : lang === 'en'
                          ? '0 PTS:'
                          : 'తప్పు (0):'}
                    </span>
                    {missionOutcome === 'correct'
                      ? activeMission.feedbackCorrect[lang]
                      : activeMission.feedbackWrong[lang]}
                  </div>
                  <button
                    type="button"
                    data-tv-id="next-mission-btn"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      advanceAfterMission();
                    }}
                    className="min-h-[48px] min-w-[48px] px-3 py-1 bg-white text-slate-950 hover:bg-yellow-300 font-bold text-xs rounded pixel-btn shrink-0 focus:outline-none focus:ring-4 focus:ring-yellow-400">
                    {gameState.level >= totalMissions
                      ? t.viewResults
                      : t.nextMission}
                  </button>
                </div>
              )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* DEDICATED BOTTOM ACTION BAR (Eco Bot, Smart Bin QR, EN/Telugu Toggle) */}
      {gameState.status === 'PLAYING' && (
        <footer className="w-full shrink-0 bg-[#070D19] border-t-2 border-slate-800 px-8 py-1 z-20 flex items-center justify-between gap-2">
          {isMobile ? (
            <div className="w-full flex items-center justify-center gap-2">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  gameAudio.playPowerupChime();
                  setIsQrOpen(false);
                  setEcoBotTopic('hint');
                  setIsEcoBotOpen(true);
                }}
                className="flex-1 max-w-[116px] min-w-[48px] min-h-[48px] h-12 touch-none bg-teal-800 active:bg-teal-700 border-2 border-cyan-300 rounded font-bold text-xs text-white flex items-center justify-center gap-1 pixel-btn">
                <Sparkles size={14} />
                <span>BOT</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  gameAudio.playPowerupChime();
                  setIsEcoBotOpen(false);
                  setIsQrOpen(true);
                }}
                className="flex-1 max-w-[116px] min-w-[48px] min-h-[48px] h-12 touch-none bg-cyan-900 active:bg-cyan-800 border-2 border-cyan-400 rounded font-bold text-xs text-white flex items-center justify-center gap-1 pixel-btn">
                <Zap size={14} />
                <span>QR</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  gameAudio.playCrispClick();
                  setLang((prev) => (prev === 'en' ? 'te' : 'en'));
                }}
                className="flex-1 max-w-[116px] min-w-[48px] min-h-[48px] h-12 touch-none bg-slate-800 active:bg-slate-700 border-2 border-amber-400 rounded font-bold text-xs text-amber-300 flex items-center justify-center pixel-btn">
                {lang === 'en' ? 'తెలుగు' : 'EN'}
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-tv-id="footer-ecobot"
                  onClick={() => {
                    gameAudio.playPowerupChime();
                    setIsQrOpen(false);
                    setEcoBotTopic('hint');
                    setIsEcoBotOpen(true);
                  }}
                  className="min-h-[48px] px-3 bg-teal-800 hover:bg-teal-700 border-2 border-cyan-400/70 rounded text-xs font-bold text-cyan-100 flex items-center gap-1.5 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
                  <Sparkles size={15} />
                  <span>{t.ecoBot} (E)</span>
                </button>
                <button
                  type="button"
                  data-tv-id="footer-qr"
                  onClick={() => {
                    gameAudio.playPowerupChime();
                    setIsEcoBotOpen(false);
                    setIsQrOpen(true);
                  }}
                  className="min-h-[48px] px-3 bg-cyan-900 hover:bg-cyan-800 border-2 border-cyan-400/60 rounded text-xs font-bold text-cyan-100 flex items-center gap-1.5 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
                  <Zap size={15} />
                  <span>{t.qrScanner} (Q)</span>
                </button>
                <button
                  type="button"
                  data-tv-id="footer-lang"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setLang((prev) => (prev === 'en' ? 'te' : 'en'));
                  }}
                  className="min-h-[48px] px-3 bg-slate-800 hover:bg-slate-700 border-2 border-amber-400/70 rounded text-xs font-bold text-amber-300 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
                  {lang === 'en' ? 'EN / తెలుగు' : 'తెలుగు / EN'}
                </button>
              </div>

              <div className="text-[11px] text-slate-400 font-medium">
                {lang === 'en'
                  ? 'Keys [1-4] or Arrows + Enter • [E] Eco Bot • [Q] QR • [Esc] Menu'
                  : '[1-4] లేదా బాణాలు + Enter • [E] ఎకో బాట్ • [Q] QR • [Esc] మెనూ'}
              </div>
            </>
          )}
        </footer>
      )}

      {/* ==================== START SCREEN ==================== */}
      {gameState.status === 'START' && !autoStartPending && assetsReady && (
        <MenuOverlay tone="neutral" zIndex={30}>
          <div
            data-tv-scope="start"
            className="w-full max-w-md max-h-[92dvh] overflow-y-auto touch-auto bg-[#0F172A] border-2 border-emerald-400 rounded-xl p-4 sm:p-5 shadow-2xl flex flex-col items-center gap-3 pixel-shadow">
            {/* Top Language & Best Score Strip */}
            <div className="w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 bg-[#090F1E] border border-amber-400/60 rounded px-2.5 py-1 text-xs font-bold text-amber-300">
                <Trophy size={14} />
                <span>
                  {t.best}: {bestScore}/100
                </span>
              </div>
              <button
                type="button"
                data-tv-id="start-lang"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setLang((prev) => (prev === 'en' ? 'te' : 'en'));
                }}
                className="min-h-[48px] px-3 bg-slate-800 hover:bg-slate-700 border border-cyan-400/60 rounded text-xs font-bold text-cyan-300 focus:outline-none focus:ring-4 focus:ring-yellow-400">
                {lang === 'en' ? 'English | తెలుగు' : 'తెలుగు | English'}
              </button>
            </div>

            {/* Pixel Emblem + Title */}
            <div className="flex flex-col items-center text-center gap-2 pt-1">
              <div className="w-12 h-12 rounded-lg bg-[#090F1E] border-2 border-emerald-400/70 flex items-center justify-center pixel-shadow">
                <Shield size={26} className="text-emerald-400" />
              </div>
              <h1 className="font-pixel text-base sm:text-xl text-emerald-400 leading-relaxed drop-shadow-[0_3px_0_#020617]">
                {t.gameTitle}
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                {t.subtitle}
              </p>
            </div>

            {/* Player Name Input */}
            <div className="w-full flex flex-col gap-1">
              <label
                htmlFor="ranger-name-input"
                className="text-[11px] font-bold text-cyan-300 uppercase">
                {lang === 'en' ? 'Player Name' : 'ప్లేయర్ పేరు'}
              </label>
              <input
                id="ranger-name-input"
                type="text"
                maxLength={18}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder={lang === 'en' ? 'Enter Name...' : 'పేరు రాయండి...'}
                className="w-full min-h-[44px] px-3 py-2 bg-[#090F1E] border-2 border-slate-700 focus:border-emerald-400 rounded text-sm text-white focus:outline-none"
              />
            </div>

            {/* Primary Start Action */}
            <button
              type="button"
              autoFocus
              data-testid="start-button"
              data-tv-id="start-play"
              data-tv-primary=""
              onClick={initGame}
              className="w-full min-h-[48px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm sm:text-base rounded-lg border-2 border-emerald-200 flex items-center justify-center gap-2 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
              <Play size={20} />
              <span>{t.startGame}</span>
            </button>

            {/* How To Play Button */}
            <button
              type="button"
              data-tv-id="start-howto"
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(true);
              }}
              className="w-full min-h-[48px] px-3 bg-slate-800 hover:bg-slate-700 border-2 border-slate-500 rounded-lg text-xs sm:text-sm font-bold text-slate-100 flex items-center justify-center gap-2 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
              <HelpCircle size={18} />
              <span>{t.howToPlay}</span>
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* ==================== GAME MENU OVERLAY (PAUSED IN-PLACE) ==================== */}
      {isGameMenuOpen && (
        <MenuOverlay tone="neutral" zIndex={45}>
          <div
            data-tv-scope="game-menu"
            className="w-full max-w-md max-h-[92dvh] overflow-y-auto touch-auto bg-[#0F172A] border-2 border-emerald-400 rounded-xl p-5 shadow-2xl flex flex-col items-center gap-3 pixel-shadow">
            <h2 className="font-pixel text-base sm:text-lg text-amber-300 mb-1">
              {lang === 'en' ? 'GAME MENU' : 'గేమ్ మెనూ'}
            </h2>

            {gameState.status === 'PLAYING' && (
              <button
                type="button"
                autoFocus
                data-tv-id="menu-resume"
                data-tv-primary=""
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen(false);
                }}
                className="w-full min-h-[48px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-lg border-2 border-emerald-200 flex items-center justify-center gap-2 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
                <Play size={18} />
                <span>{lang === 'en' ? 'RESUME' : 'కొనసాగించు'}</span>
              </button>
            )}

            {/* SFX Mute Toggle (Zero BGM) */}
            <button
              type="button"
              data-tv-id="menu-sfx-toggle"
              onClick={() => {
                const muted = gameAudio.toggleMute();
                setIsSfxMuted(muted);
                if (!muted) gameAudio.playCrispClick();
              }}
              className="w-full min-h-[48px] px-3 bg-slate-800 hover:bg-slate-700 border-2 border-emerald-500/60 rounded-lg text-xs font-bold text-emerald-200 flex items-center justify-center gap-2 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
              {isSfxMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              <span>
                {lang === 'en' ? 'Sound Effects' : 'శబ్దాలు (SFX)'}:{' '}
                {isSfxMuted ? 'Off' : 'On'}
              </span>
            </button>

            {gameState.status === 'PLAYING' && (
              <button
                type="button"
                data-tv-id="menu-retry-level"
                onClick={() => {
                  setIsGameMenuOpen(false);
                  startRun(
                    gameStateRef.current.level,
                    levelStartScoreRef.current,
                  );
                }}
                className="w-full min-h-[48px] bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-lg border-2 border-amber-200 flex items-center justify-center gap-2 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
                <RotateCw size={18} />
                <span>
                  {lang === 'en' ? 'TRY LEVEL AGAIN' : 'మిషన్ మళ్లీ ప్రయత్నించు'}
                </span>
              </button>
            )}

            <button
              type="button"
              data-tv-id="menu-howto"
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(true);
              }}
              className="w-full min-h-[48px] bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-sm rounded-lg border-2 border-slate-500 flex items-center justify-center gap-2 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
              <Info size={18} />
              <span>{t.howToPlay}</span>
            </button>

            <button
              type="button"
              data-tv-id="menu-quit"
              onClick={returnToHome}
              className="w-full min-h-[48px] bg-red-900 hover:bg-red-800 text-red-100 font-bold text-sm rounded-lg border-2 border-red-400/70 flex items-center justify-center gap-2 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
              <Home size={18} />
              <span>{lang === 'en' ? 'QUIT TO MENU' : 'హోమ్ మెనూకు వెళ్ళు'}</span>
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* ==================== RESULTS SCREEN: VICTORY (>=70) OR TRAINEE DEBRIEF (<70) ==================== */}
      {(gameState.status === 'VICTORY' || gameState.status === 'GAME_OVER') && (
        <MenuOverlay tone="neutral" zIndex={35}>
          <div
            data-tv-scope="results"
            className="w-full max-w-md max-h-[92dvh] overflow-y-auto touch-auto bg-[#0F172A] border-2 border-amber-400 rounded-xl p-4 sm:p-5 shadow-2xl flex flex-col items-center gap-2.5 sm:gap-3 pixel-shadow">
            {gameState.status === 'VICTORY' ? (
              <img
                src="assets/images/pixel_trophy.png"
                alt="Golden City Trophy"
                className="w-24 h-20 sm:w-28 sm:h-24 object-contain drop-shadow-lg"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-[#090F1E] border-2 border-orange-400/70 flex items-center justify-center pixel-shadow">
                <Shield size={32} className="text-orange-300" />
              </div>
            )}

            <h2
              className={`font-pixel text-sm sm:text-lg text-center leading-relaxed ${
                gameState.status === 'VICTORY'
                  ? 'text-amber-300'
                  : 'text-orange-300'
              }`}>
              {gameState.status === 'VICTORY'
                ? lang === 'en'
                  ? 'GOLDEN CITY TROPHY!'
                  : 'గోల్డెన్ సిటీ ట్రోఫీ!'
                : lang === 'en'
                  ? 'CITY TRAINEE DEBRIEF'
                  : 'సిటీ ట్రైనీ రిపోర్ట్'}
            </h2>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
              <span className="text-cyan-300">
                {lang === 'en' ? 'Player' : 'ప్లేయర్'}: {playerName}
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-300 bg-[#090F1E] border border-emerald-500/50 rounded px-2 py-0.5 tabular-nums">
                <Clock size={13} className="text-emerald-400 shrink-0" />
                <span>
                  {lang === 'en' ? 'Total Time' : 'మొత్తం సమయం'}:{' '}
                  {totalElapsedDisplay}
                </span>
              </span>
            </div>

            <div className="text-2xl sm:text-3xl font-black text-white">
              {gameState.score}{' '}
              <span className="text-sm sm:text-base text-slate-400">
                / 100 PTS
              </span>
            </div>

            {/* Breakdown Grid (10 Missions) */}
            <div className="w-full grid grid-cols-3 gap-2 text-center">
              <div className="bg-emerald-950 border border-emerald-500/60 rounded p-2">
                <div className="text-base sm:text-lg font-black text-emerald-300">
                  {runSummary.correct}
                </div>
                <div className="text-[11px] text-emerald-200">
                  {lang === 'en' ? 'Correct' : 'సరైనవి'}
                </div>
              </div>
              <div className="bg-amber-950 border border-amber-500/60 rounded p-2">
                <div className="text-base sm:text-lg font-black text-amber-300">
                  {runSummary.wrong}
                </div>
                <div className="text-[11px] text-amber-200">
                  {lang === 'en' ? 'Incorrect' : 'తప్పులు'}
                </div>
              </div>
              <div className="bg-red-950 border border-red-500/60 rounded p-2">
                <div className="text-base sm:text-lg font-black text-red-300">
                  {runSummary.missed}
                </div>
                <div className="text-[11px] text-red-200">
                  {lang === 'en' ? 'Missed' : 'మిస్'}
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-300 text-center leading-relaxed">
              {gameState.status === 'VICTORY'
                ? lang === 'en'
                  ? 'Outstanding civic dispatch across all 10 missions! Your Smart Bin decisions kept the eco-city clean.'
                  : '10 మిషన్లలో అద్భుతమైన నగర సేవ! మీ స్మార్ట్ బిన్ నిర్ణయాలతో నగరం పరిశుభ్రంగా మారింది.'
                : lang === 'en'
                  ? `Score ${victoryThreshold}+ out of 100 to win the Golden City Trophy. Try again to boost your city dispatch score!`
                  : `గోల్డెన్ సిటీ ట్రోఫీ గెలవడానికి 100కు ${victoryThreshold}+ పాయింట్లు సాధించాలి. మళ్లీ ప్రయత్నించండి!`}
            </p>

            {/* Primary Replay Action */}
            <button
              type="button"
              autoFocus
              data-testid="start-button"
              data-tv-id="results-primary"
              data-tv-primary=""
              onClick={resetGame}
              className="w-full min-h-[48px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-lg border-2 border-emerald-200 flex items-center justify-center gap-2 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
              <RotateCw size={18} />
              <span>{lang === 'en' ? 'PLAY AGAIN' : 'మళ్లీ ఆడండి'}</span>
            </button>

            {/* Return to Home Action */}
            <button
              type="button"
              data-tv-id="results-home"
              onClick={returnToHome}
              className="w-full min-h-[48px] px-3 bg-slate-800 hover:bg-slate-700 border-2 border-slate-500 rounded-lg text-xs sm:text-sm font-bold text-slate-100 flex items-center justify-center gap-2 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
              <Home size={18} />
              <span>
                {lang === 'en' ? 'RETURN TO HOME' : 'హోమ్‌కు తిరిగి వెళ్ళండి'}
              </span>
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* ==================== ECO BOT BILINGUAL AI DRAWER ==================== */}
      {isEcoBotOpen && (
        <MenuOverlay tone="neutral" zIndex={55}>
          <div
            data-tv-scope="ecobot"
            className="w-full max-w-md max-h-[92dvh] overflow-y-auto touch-auto bg-[#0F172A] border-2 border-cyan-400 rounded-xl p-4 sm:p-5 shadow-2xl flex flex-col gap-2.5 sm:gap-3 pixel-shadow">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <img
                  src="assets/images/eco_bot_mascot.png"
                  alt="Eco Bot Mascot"
                  className="w-10 h-14 object-contain"
                />
                <div>
                  <h3 className="font-pixel text-xs text-cyan-300">
                    {lang === 'en' ? 'ECO BOT AI' : 'ఎకో బాట్ AI'}
                  </h3>
                  <div className="text-[11px] text-emerald-300">
                    {lang === 'en'
                      ? 'Non-Spoiler Civic Guide'
                      : 'సహాయక మార్గదర్శి'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-tv-id="ecobot-lang"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setLang((prev) => (prev === 'en' ? 'te' : 'en'));
                  }}
                  className="min-h-[48px] px-2.5 bg-slate-800 hover:bg-slate-700 border border-amber-400/70 rounded text-xs font-bold text-amber-300 focus:outline-none focus:ring-2 focus:ring-yellow-400">
                  {lang === 'en' ? 'తెలుగు' : 'EN'}
                </button>
                <button
                  type="button"
                  autoFocus
                  data-tv-id="ecobot-close"
                  data-tv-primary=""
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsEcoBotOpen(false);
                  }}
                  className="min-w-[48px] min-h-[48px] bg-slate-800 hover:bg-red-700 border border-slate-500 rounded flex items-center justify-center text-white focus:outline-none focus:ring-4 focus:ring-yellow-400">
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Topic Selector Chips */}
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['hint', lang === 'en' ? 'Mission Hint' : 'మిషన్ హింట్'],
                  ['howto', lang === 'en' ? 'How To Play' : 'ఆడే విధానం'],
                  ['scoring', lang === 'en' ? '100-Pt Scoring' : 'స్కోరింగ్'],
                  ['sorting', lang === 'en' ? 'Waste Guide' : 'చెత్త గైడ్'],
                  ['missions', lang === 'en' ? 'All 10 Missions' : '10 మిషన్లు'],
                ] as Array<[EcoBotTopic, string]>
              ).map(([topicKey, label]) => (
                <button
                  key={topicKey}
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setEcoBotTopic(topicKey);
                  }}
                  className={`min-h-[48px] px-2 py-1 rounded border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-yellow-400 ${
                    ecoBotTopic === topicKey
                      ? 'bg-cyan-500 text-slate-950 border-cyan-200'
                      : 'bg-slate-800 text-slate-200 border-slate-600 hover:bg-slate-700'
                  }`}>
                  {label}
                </button>
              ))}
            </div>

            {/* Speech Bubble Output */}
            <div className="bg-[#090F1E] border-2 border-cyan-500/50 rounded-lg p-3 text-xs sm:text-sm text-slate-100 leading-relaxed min-h-[88px]">
              {getEcoBotReply(
                ecoBotTopic,
                lang,
                gameState.status === 'PLAYING' ? activeMission : null,
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setIsEcoBotOpen(false);
              }}
              className="w-full min-h-[48px] bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-lg pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
              {lang === 'en' ? 'BACK TO DISPATCH' : 'తిరిగి వెళ్ళండి'}
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* ==================== SMART BIN QR INSPECTOR MODAL ==================== */}
      {isQrOpen && (
        <MenuOverlay tone="neutral" zIndex={55}>
          <div
            data-tv-scope="qr-inspector"
            className="w-full max-w-md max-h-[92dvh] overflow-y-auto touch-auto bg-[#0F172A] border-2 border-emerald-400 rounded-xl p-4 sm:p-5 shadow-2xl flex flex-col gap-3 pixel-shadow">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Zap size={20} className="text-cyan-400" />
                <h3 className="font-pixel text-xs text-emerald-300">
                  {t.qrScanner}
                </h3>
              </div>
              <button
                type="button"
                autoFocus
                data-tv-id="qr-close"
                data-tv-primary=""
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsQrOpen(false);
                }}
                className="min-w-[48px] min-h-[48px] bg-slate-800 hover:bg-red-700 border border-slate-500 rounded flex items-center justify-center text-white focus:outline-none focus:ring-4 focus:ring-yellow-400">
                <X size={18} />
              </button>
            </div>

            {gameState.status !== 'PLAYING' && (
              <div className="grid grid-cols-3 gap-1.5">
                {SAMPLE_SMART_BINS.map((bin, idx) => (
                  <button
                    key={bin.binId}
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setSelectedSampleBinIdx(idx);
                    }}
                    className={`min-h-[48px] px-1.5 py-1 rounded border text-[11px] font-bold focus:outline-none focus:ring-2 focus:ring-yellow-400 ${
                      selectedSampleBinIdx === idx
                        ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                        : 'bg-slate-800 text-slate-200 border-slate-600'
                    }`}>
                    {bin.binId}
                  </button>
                ))}
              </div>
            )}

            <div className="bg-[#090F1E] border-2 border-cyan-500/40 rounded-lg p-3 flex items-center gap-3">
              <img
                src="assets/images/smart_bin_qr.png"
                alt="Smart Bin QR"
                className="w-14 h-24 object-contain shrink-0"
              />
              <div className="flex-1 min-w-0 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-cyan-300 truncate">
                    {inspectedBin.binId}
                  </span>
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                    {inspectedBin.qrHash}
                  </span>
                </div>
                <div className="text-slate-200 font-semibold">
                  {lang === 'en' ? inspectedBin.zoneEn : inspectedBin.zoneTe}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`font-bold ${
                      inspectedBin.fillPct >= 85
                        ? 'text-red-400'
                        : 'text-emerald-400'
                    }`}>
                    {inspectedBin.fillPct}% FULL
                  </span>
                  <span className="text-amber-300 font-bold">
                    {inspectedBin.weightKg} kg
                  </span>
                </div>
                <div className="text-slate-400">
                  {lang === 'en'
                    ? inspectedBin.wasteTypeEn
                    : inspectedBin.wasteTypeTe}{' '}
                  • {inspectedBin.lastScan}
                </div>
              </div>
            </div>

            <div className="bg-emerald-950 border border-emerald-500/50 rounded p-2.5 text-xs text-emerald-200 leading-relaxed">
              {lang === 'en' ? inspectedBin.ruleEn : inspectedBin.ruleTe}
            </div>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setIsQrOpen(false);
              }}
              className="w-full min-h-[48px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
              {lang === 'en' ? 'CLOSE SCANNER' : 'మూసివేయండి'}
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* ==================== HOW TO PLAY MODAL ==================== */}
      {isHowToPlayOpen && (
        <MenuOverlay tone="neutral" zIndex={60}>
          <div
            data-tv-scope="howto"
            className="w-full max-w-md max-h-[92dvh] overflow-y-auto touch-auto bg-[#0F172A] border-2 border-amber-400 rounded-xl p-4 sm:p-6 shadow-2xl flex flex-col gap-3 pixel-shadow">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-pixel text-sm text-amber-300">
                {t.howToPlay}
              </h3>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setLang((prev) => (prev === 'en' ? 'te' : 'en'));
                }}
                className="min-h-[48px] px-3 bg-slate-800 border border-cyan-400/60 rounded text-xs font-bold text-cyan-300">
                {lang === 'en' ? 'తెలుగు' : 'English'}
              </button>
            </div>

            <div className="bg-[#090F1E] border border-slate-700 rounded-lg p-3.5 text-xs sm:text-sm text-slate-200 space-y-2 leading-relaxed">
              {lang === 'en' ? (
                <>
                  <p>
                    <strong className="text-emerald-300">1. Objective:</strong>{' '}
                    Solve 10 city waste dispatch missions worth{' '}
                    <strong>10 points each</strong> (100 points max). Score{' '}
                    <strong>{victoryThreshold}+ points</strong> to earn the
                    Golden City Trophy!
                  </p>
                  <p>
                    <strong className="text-amber-300">
                      2. Stop Clock (Stopwatch):
                    </strong>{' '}
                    An upward-counting stop clock tracks your elapsed dispatch
                    time with no countdown limit. Submitting locks your choice
                    immediately.
                  </p>
                  <p>
                    <strong className="text-cyan-300">
                      3. Tools & Controls:
                    </strong>{' '}
                    Tap/Click any option or press keys <strong>1-4</strong>. Use{' '}
                    <strong>Smart Bin QR (Q)</strong> for live telemetry and{' '}
                    <strong>Eco Bot (E)</strong> for hints in English or
                    Telugu.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <strong className="text-emerald-300">1. లక్ష్యం:</strong>{' '}
                    మొత్తం <strong>100 పాయింట్ల</strong> కోసం 10 నగర వ్యర్థ
                    డిస్పాచ్ మిషన్లను (ఒక్కోటి 10 పాయింట్లు) పూర్తి చేయండి.{' '}
                    <strong>{victoryThreshold}+ పాయింట్లు</strong> సాధిస్తే
                    గోల్డెన్ సిటీ ట్రోఫీ వస్తుంది!
                  </p>
                  <p>
                    <strong className="text-amber-300">
                      2. స్టాప్ క్లాక్ (స్టాప్‌వాచ్):
                    </strong>{' '}
                    సమయ పరిమితి లేకుండా మీరు తీసుకునే సమయాన్ని స్టాప్ క్లాక్
                    పైకి లెక్కిస్తుంది. సమాధానం ఎంచుకున్నాక లాక్ అవుతుంది.
                  </p>
                  <p>
                    <strong className="text-cyan-300">
                      3. కంట్రోల్స్ & టూల్స్:
                    </strong>{' '}
                    ఆప్షన్‌పై ట్యాప్ చేయండి లేదా <strong>1-4</strong> కీలు
                    వాడండి. QR కోసం <strong>Q</strong>, ఎకో బాట్ కోసం{' '}
                    <strong>E</strong> నొక్కండి.
                  </p>
                </>
              )}
            </div>

            <button
              type="button"
              autoFocus
              data-tv-id="howto-close"
              data-tv-primary=""
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(false);
              }}
              className="w-full min-h-[48px] bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm rounded-lg flex items-center justify-center gap-2 pixel-btn focus:outline-none focus:ring-4 focus:ring-yellow-400">
              <ArrowLeft size={18} />
              <span>{lang === 'en' ? 'CLOSE' : 'మూసివేయండి'}</span>
            </button>
          </div>
        </MenuOverlay>
      )}
    </div>
  );
}
