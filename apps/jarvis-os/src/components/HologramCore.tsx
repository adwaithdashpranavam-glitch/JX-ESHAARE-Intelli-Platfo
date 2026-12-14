import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  CameraOff,
  Hand,
  Sparkles,
  X,
  Settings,
  Sliders,
  Volume2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Compass,
  Vibrate
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

export type JarvisVisualState =
  | 'IDLE'
  | 'LISTENING'
  | 'THINKING'
  | 'SPEAKING'
  | 'SATELLITE_UPLINK'
  | 'NEURAL_SYNC'
  | 'CODE_MODE';

interface HologramCoreProps {
  state: JarvisVisualState;
  audioActive?: boolean;
  onCoreClick?: () => void;
  onStateChange?: (state: JarvisVisualState) => void;
}

export type GestureType = 'NONE' | 'ROTATE' | 'PINCH_CONTRACT' | 'PALM_EXPAND' | 'SWIPE_CYCLE';

export type HapticEventType =
  | 'IDLE'
  | 'ROTATE_DETENT'
  | 'PINCH_ZOOM'
  | 'TWIST_GIMBAL'
  | 'BOUNDARY_SNAP'
  | 'RESET_LOCK';

interface HapticRipple {
  id: number;
  x: number;
  y: number;
  kind: HapticEventType;
}

interface TouchVectorOverlay {
  active: boolean;
  touchCount: number;
  centerX: number;
  centerY: number;
  p1?: { x: number; y: number };
  p2?: { x: number; y: number };
}

const MIN_ZOOM = 0.55;
const MAX_ZOOM = 2.25;

// Pre-allocated reusable Three.js colors (zero GC in render loop)
const _currentColor = new THREE.Color();
const _targetColor = new THREE.Color();

export const HologramCore: React.FC<HologramCoreProps> = ({
  state,
  audioActive = false,
  onCoreClick,
  onStateChange
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<JarvisVisualState>(state);
  const audioActiveRef = useRef<boolean>(audioActive);

  // Gesture Camera Tracking Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const gestureAnimRef = useRef<number | null>(null);

  // Camera Gesture State
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [currentGesture, setCurrentGesture] = useState<GestureType>('NONE');
  const [handCoords, setHandCoords] = useState<{ x: number; y: number } | null>(null);
  const [handDetected, setHandDetected] = useState(false);

  // Custom Gesture Mapping & Adaptive Voice Tone Config
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [gestureMappings, setGestureMappings] = useState({
    PINCH: 'Compress Core & Mute Audio',
    PALM: 'Expand Holographic Mesh',
    SWIPE: 'Cycle Operational Mode',
    FIST: 'Deploy Deep Sleep Protocol'
  });
  const [voiceToneConfig, setVoiceToneConfig] = useState({
    autoSyncWithEmotion: true,
    pitch: 0.95,
    speed: 1.05
  });

  // Shared 3D orientation & zoom references driven by touch gestures, pointer drag, or camera
  const gestureTargetRot = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const gestureScaleFactor = useRef<number>(1.0);
  const lastCentroidX = useRef<number | null>(null);
  const lastSwipeTime = useRef<number>(0);

  // Multi-Touch & Pointer 3D Gesture Refs
  const touchRotationTarget = useRef<{ x: number; y: number; z: number }>({ x: 0, y: 0, z: 0 });
  const touchZoomTarget = useRef<number>(1.0);
  const isTouchInteracting = useRef<boolean>(false);
  const lastDetentAngleDeg = useRef<number>(0);
  const lastDetentZoomStep = useRef<number>(10);
  const lastHapticTime = useRef<number>(0);
  const rippleCounter = useRef<number>(0);
  const wasDraggingRef = useRef<boolean>(false);

  // Real-Time Haptic Feedback Simulation UI State
  const [zoomLevelUI, setZoomLevelUI] = useState<number>(1.0);
  const [rotationUI, setRotationUI] = useState<{ yaw: number; pitch: number; roll: number }>({
    yaw: 0,
    pitch: 0,
    roll: 0
  });
  const [hapticEvent, setHapticEvent] = useState<HapticEventType>('IDLE');
  const [hapticIntensity, setHapticIntensity] = useState<number>(0);
  const [hapticAnimKey, setHapticAnimKey] = useState<number>(0);
  const [hapticRipples, setHapticRipples] = useState<HapticRipple[]>([]);
  const [touchOverlay, setTouchOverlay] = useState<TouchVectorOverlay>({
    active: false,
    touchCount: 0,
    centerX: 50,
    centerY: 50
  });

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    audioActiveRef.current = audioActive;
  }, [audioActive]);

  // Trigger simulated tactile + CSS + acoustic haptic pulse
  const triggerHapticFeedback = useCallback(
    (
      type: HapticEventType,
      intensity: number,
      focalPoint?: { x: number; y: number },
      forceSound = false
    ) => {
      const now = performance.now();
      const minInterval = type === 'BOUNDARY_SNAP' || type === 'RESET_LOCK' ? 80 : 55;
      if (!forceSound && now - lastHapticTime.current < minInterval) return;
      lastHapticTime.current = now;

      const clampedIntensity = Math.min(100, Math.max(15, Math.round(intensity)));
      setHapticEvent(type);
      setHapticIntensity(clampedIntensity);
      setHapticAnimKey((prev) => prev + 1);

      // Hardware Vibration API if supported on mobile/touch device
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        if (type === 'BOUNDARY_SNAP') {
          navigator.vibrate([18, 24, 28]);
        } else if (type === 'RESET_LOCK') {
          navigator.vibrate([14, 18, 14]);
        } else {
          navigator.vibrate(10);
        }
      }

      // Subtle acoustic detent tick when audio is enabled or forced
      if (audioActiveRef.current || forceSound) {
        jarvisAudio.playSound(type === 'BOUNDARY_SNAP' ? 'synapse' : 'blip');
      }

      // Spawn CSS shockwave ripple at touch focal point
      if (focalPoint) {
        const id = ++rippleCounter.current;
        setHapticRipples((prev) => [...prev.slice(-4), { id, x: focalPoint.x, y: focalPoint.y, kind: type }]);
        window.setTimeout(() => {
          setHapticRipples((prev) => prev.filter((r) => r.id !== id));
        }, 540);
      }
    },
    []
  );

  // Decay haptic intensity smoothly back to baseline via CSS transitions
  useEffect(() => {
    if (hapticIntensity <= 0) return;
    const timer = window.setTimeout(() => {
      setHapticIntensity(0);
      setHapticEvent('IDLE');
    }, 260);
    return () => window.clearTimeout(timer);
  }, [hapticIntensity, hapticAnimKey]);

  // Programmatic Zoom / Rotation / Reset controls with Haptic Simulation
  const handleManualZoomStep = useCallback(
    (delta: number) => {
      const rawNext = touchZoomTarget.current + delta;
      const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(rawNext.toFixed(2))));
      const hitBoundary = rawNext < MIN_ZOOM || rawNext > MAX_ZOOM;
      touchZoomTarget.current = clamped;
      gestureScaleFactor.current = clamped;
      setZoomLevelUI(clamped);

      const rect = containerRef.current?.getBoundingClientRect();
      const focal = rect ? { x: rect.width / 2, y: rect.height / 2 } : undefined;
      triggerHapticFeedback(hitBoundary ? 'BOUNDARY_SNAP' : 'PINCH_ZOOM', hitBoundary ? 95 : 65, focal, true);
    },
    [triggerHapticFeedback]
  );

  const handleManualRotateStep = useCallback(() => {
    touchRotationTarget.current.y += Math.PI / 6; // +30 deg yaw step
    const yawDeg = Math.round(((touchRotationTarget.current.y * 180) / Math.PI) % 360);
    const pitchDeg = Math.round((touchRotationTarget.current.x * 180) / Math.PI);
    const rollDeg = Math.round((touchRotationTarget.current.z * 180) / Math.PI);
    setRotationUI({ yaw: yawDeg, pitch: pitchDeg, roll: rollDeg });

    const rect = containerRef.current?.getBoundingClientRect();
    const focal = rect ? { x: rect.width / 2, y: rect.height / 2 } : undefined;
    triggerHapticFeedback('ROTATE_DETENT', 60, focal, true);
  }, [triggerHapticFeedback]);

  const handleResetTransform = useCallback(() => {
    touchRotationTarget.current = { x: 0, y: 0, z: 0 };
    gestureTargetRot.current = { x: 0, y: 0 };
    touchZoomTarget.current = 1.0;
    gestureScaleFactor.current = 1.0;
    lastDetentAngleDeg.current = 0;
    lastDetentZoomStep.current = 10;
    setZoomLevelUI(1.0);
    setRotationUI({ yaw: 0, pitch: 0, roll: 0 });

    const rect = containerRef.current?.getBoundingClientRect();
    const focal = rect ? { x: rect.width / 2, y: rect.height / 2 } : undefined;
    triggerHapticFeedback('RESET_LOCK', 85, focal, true);
  }, [triggerHapticFeedback]);

  // Turn Camera On / Off
  const toggleCamera = useCallback(async () => {
    if (isCameraActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (gestureAnimRef.current) {
        cancelAnimationFrame(gestureAnimRef.current);
        gestureAnimRef.current = null;
      }
      setIsCameraActive(false);
      setHandDetected(false);
      setCurrentGesture('NONE');
      gestureTargetRot.current = { x: 0, y: 0 };
      gestureScaleFactor.current = touchZoomTarget.current;
      jarvisAudio.playSound('blip');
      return;
    }

    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('MediaDevices API not available in current context');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 320 },
          height: { ideal: 240 },
          facingMode: 'user'
        },
        audio: false
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setIsCameraActive(true);
      jarvisAudio.playSound('synapse');
      jarvisAudio.speakJarvis(
        'Camera gesture recognition initialized. Master Leo may manipulate the 3D core with hand movements.'
      );
    } catch (err: any) {
      console.warn('Camera access unavailable or restricted in iframe, falling back to touch/mouse navigation:', err);
      setCameraError('Camera restricted by environment. Multi-touch pinch & rotate active.');
      jarvisAudio.playSound('blip');
      setTimeout(() => setCameraError(null), 3000);
    }
  }, [isCameraActive]);

  // Camera Frame Processing Loop: Skin & Hand Motion Centroid Tracking
  useEffect(() => {
    if (!isCameraActive || !videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    let isRunning = true;

    const processFrame = () => {
      if (!isRunning) return;

      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        const width = canvas.width;
        const height = canvas.height;

        ctx.save();
        ctx.scale(-1, 1);
        ctx.drawImage(video, -width, 0, width, height);
        ctx.restore();

        const frame = ctx.getImageData(0, 0, width, height);
        const data = frame.data;
        const len = data.length;

        let totalX = 0;
        let totalY = 0;
        let skinPixels = 0;

        let minX = width;
        let maxX = 0;
        let minY = height;
        let maxY = 0;

        for (let i = 0; i < len; i += 16) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          const isSkin =
            r > 80 &&
            g > 45 &&
            b > 25 &&
            r > g &&
            r > b &&
            r - g > 12 &&
            Math.abs(r - g) < 140 &&
            Math.max(r, g, b) - Math.min(r, g, b) > 15;

          if (isSkin) {
            const pixelIdx = i / 4;
            const x = pixelIdx % width;
            const y = Math.floor(pixelIdx / width);

            totalX += x;
            totalY += y;
            skinPixels++;

            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }

        const hasHand = skinPixels > 280;

        if (hasHand) {
          const cx = totalX / skinPixels;
          const cy = totalY / skinPixels;
          const bboxWidth = maxX - minX;
          const bboxHeight = maxY - minY;
          const bboxArea = bboxWidth * bboxHeight;

          setHandDetected(true);
          setHandCoords({ x: Math.round(cx), y: Math.round(cy) });

          const normX = cx / width - 0.5;
          const normY = cy / height - 0.5;

          gestureTargetRot.current.y = normX * Math.PI * 2.2;
          gestureTargetRot.current.x = -normY * Math.PI * 1.5;

          const now = Date.now();

          if (lastCentroidX.current !== null && now - lastSwipeTime.current > 800) {
            const dx = cx - lastCentroidX.current;
            if (Math.abs(dx) > 38) {
              lastSwipeTime.current = now;
              setCurrentGesture('SWIPE_CYCLE');
              jarvisAudio.playSound('satellite');

              const states: JarvisVisualState[] = [
                'IDLE',
                'THINKING',
                'NEURAL_SYNC',
                'SATELLITE_UPLINK',
                'CODE_MODE'
              ];
              const nextIdx = (states.indexOf(stateRef.current) + 1) % states.length;
              if (onStateChange) {
                onStateChange(states[nextIdx]);
              }
            }
          }
          lastCentroidX.current = cx;

          if (bboxArea < 2400) {
            setCurrentGesture('PINCH_CONTRACT');
            gestureScaleFactor.current = 0.72;
          } else if (bboxArea > 8500) {
            setCurrentGesture('PALM_EXPAND');
            gestureScaleFactor.current = 1.35;
          } else {
            setCurrentGesture('ROTATE');
            gestureScaleFactor.current = touchZoomTarget.current;
          }

          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(minX, minY, bboxWidth, bboxHeight);

          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 14, 0, Math.PI * 2);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(cx - 20, cy);
          ctx.lineTo(cx + 20, cy);
          ctx.moveTo(cx, cy - 20);
          ctx.lineTo(cx, cy + 20);
          ctx.stroke();

          ctx.fillStyle = '#38bdf8';
          ctx.font = '10px JetBrains Mono, monospace';
          ctx.fillText(
            `LEO (ADWAITH DAS) HAND [${Math.round(cx)}, ${Math.round(cy)}]`,
            minX,
            Math.max(12, minY - 6)
          );
        } else {
          setHandDetected(false);
          setCurrentGesture('NONE');
          lastCentroidX.current = null;
          gestureScaleFactor.current = touchZoomTarget.current;
        }
      }

      gestureAnimRef.current = requestAnimationFrame(processFrame);
    };

    gestureAnimRef.current = requestAnimationFrame(processFrame);

    return () => {
      isRunning = false;
      if (gestureAnimRef.current) cancelAnimationFrame(gestureAnimRef.current);
    };
  }, [isCameraActive, onStateChange]);

  // Main Three.js Scene Setup, Multi-Touch Gesture Engine & Render Loop
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Detect software WebGL guard
    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 500;

    // Scene & Camera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090d16);
    scene.fog = new THREE.FogExp2(0x090d16, 0.04);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 5.0);
    camera.lookAt(0, 0, 0);

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setClearColor(0x090d16, 1);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isSoftwareGl ? 1 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    // Studio Environment Reflection Map for Metallic PBR Rings
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // Procedural HUD Canvas Texture for Floor Reticle
    const createReticleTexture = () => {
      const size = 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return new THREE.Texture();

      ctx.clearRect(0, 0, size, size);
      const center = size / 2;

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(center, center, 220, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.arc(center, center, 180, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(56, 189, 248, 0.8)';
      for (let i = 0; i < 36; i++) {
        const angle = (i * Math.PI) / 18;
        const r1 = i % 9 === 0 ? 190 : 205;
        const r2 = 220;
        ctx.beginPath();
        ctx.moveTo(center + Math.cos(angle) * r1, center + Math.sin(angle) * r1);
        ctx.lineTo(center + Math.cos(angle) * r2, center + Math.sin(angle) * r2);
        ctx.strokeStyle = i % 9 === 0 ? 'rgba(56, 189, 248, 0.9)' : 'rgba(56, 189, 248, 0.3)';
        ctx.lineWidth = i % 9 === 0 ? 3 : 1.5;
        ctx.stroke();
      }

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      return texture;
    };

    // PBR Studio Lighting
    const keyLight = new THREE.DirectionalLight(0x38bdf8, 2.5);
    keyLight.position.set(4, 8, 5);
    scene.add(keyLight);

    const fillLight = new THREE.HemisphereLight(0x38bdf8, 0x030712, 1.2);
    scene.add(fillLight);

    const amberAccentLight = new THREE.PointLight(0xf59e0b, 1.8, 10);
    amberAccentLight.position.set(-3, -1, 2);
    scene.add(amberAccentLight);

    // Composite Procedural Model
    const jarvisGroup = new THREE.Group();
    scene.add(jarvisGroup);

    // Part 1: Outer Gimbal Ring with Metallic PBR
    const outerRingGeo = new THREE.TorusGeometry(1.6, 0.035, 16, 100);
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: 0x0f2b48,
      metalness: 0.85,
      roughness: 0.25,
      emissive: 0x0369a1,
      emissiveIntensity: 0.5
    });
    const outerRingMesh = new THREE.Mesh(outerRingGeo, outerRingMat);
    jarvisGroup.add(outerRingMesh);

    // Part 2: Inner Counter-rotating Beryllium Ring with Brass Pivots
    const midRingGeo = new THREE.TorusGeometry(1.25, 0.045, 16, 80);
    const midRingMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      metalness: 0.9,
      roughness: 0.15,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.8
    });
    const midRingMesh = new THREE.Mesh(midRingGeo, midRingMat);
    midRingMesh.rotation.x = Math.PI / 4;
    jarvisGroup.add(midRingMesh);

    // Part 3: Secondary Accent Pivot Brackets
    const pivotGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.15, 16);
    const pivotMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.95,
      roughness: 0.1
    });
    const pivot1 = new THREE.Mesh(pivotGeo, pivotMat);
    pivot1.position.set(1.25, 0, 0);
    midRingMesh.add(pivot1);

    const pivot2 = new THREE.Mesh(pivotGeo, pivotMat);
    pivot2.position.set(-1.25, 0, 0);
    midRingMesh.add(pivot2);

    // Part 4: Toroidal Magnetic Arc Reactor Ring
    const innerToroidGeo = new THREE.TorusGeometry(0.85, 0.06, 20, 64);
    const innerToroidMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.7,
      roughness: 0.2,
      wireframe: true,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.0
    });
    const innerToroidMesh = new THREE.Mesh(innerToroidGeo, innerToroidMat);
    jarvisGroup.add(innerToroidMesh);

    // Part 5: Central Arc Reactor Crystal
    const coreCrystalGeo = new THREE.IcosahedronGeometry(0.48, 1);
    const coreCrystalMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      metalness: 0.2,
      roughness: 0.1,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.2,
      wireframe: false
    });
    const coreCrystalMesh = new THREE.Mesh(coreCrystalGeo, coreCrystalMat);
    jarvisGroup.add(coreCrystalMesh);

    // Outer Crystal Cage
    const outerCageGeo = new THREE.IcosahedronGeometry(0.62, 1);
    const outerCageMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.45
    });
    const outerCageMesh = new THREE.Mesh(outerCageGeo, outerCageMat);
    jarvisGroup.add(outerCageMesh);

    // Part 6: Orbital Particle Swarm
    const particleCount = isSoftwareGl ? 500 : 1200;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleSpeeds = new Float32Array(particleCount);
    const particleRadii = new Float32Array(particleCount);
    const particleAngles = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const r = 0.9 + Math.random() * 1.5;
      const angle = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 1.6;

      particlePositions[i * 3] = Math.cos(angle) * r;
      particlePositions[i * 3 + 1] = y;
      particlePositions[i * 3 + 2] = Math.sin(angle) * r;

      particleRadii[i] = r;
      particleAngles[i] = angle;
      particleSpeeds[i] = (Math.random() * 0.8 + 0.4) * (Math.random() > 0.5 ? 1 : -1);
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    const particleMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.045,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending
    });
    const particleSystem = new THREE.Points(particleGeo, particleMat);
    jarvisGroup.add(particleSystem);

    // Part 7: Equalizer Frequency Spectrum Ring
    const eqBarsCount = 18;
    const eqBarMeshes: THREE.Mesh[] = [];
    const eqGroup = new THREE.Group();
    jarvisGroup.add(eqGroup);

    for (let i = 0; i < eqBarsCount; i++) {
      const angle = (i / eqBarsCount) * Math.PI * 2;
      const barGeo = new THREE.BoxGeometry(0.04, 0.3, 0.04);
      const barMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.7
      });
      const barMesh = new THREE.Mesh(barGeo, barMat);
      barMesh.position.set(Math.cos(angle) * 1.9, 0, Math.sin(angle) * 1.9);
      barMesh.lookAt(0, 0, 0);
      eqGroup.add(barMesh);
      eqBarMeshes.push(barMesh);
    }

    // Part 8: Reticle Hologram Floor Projection
    const floorTexture = createReticleTexture();
    const floorGeo = new THREE.PlaneGeometry(4.2, 4.2);
    const floorMat = new THREE.MeshBasicMaterial({
      map: floorTexture,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -1.5;
    scene.add(floorMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // =========================================================================
    // Multi-Touch (Pinch-to-Zoom & 2-Finger Rotate / 1-Finger Orbit) & Pointer
    // =========================================================================
    let isPointerDragging = false;
    let pointerStartX = 0;
    let pointerStartY = 0;
    let dragDistanceMoved = 0;

    let initialPinchDistance: number | null = null;
    let initialPinchZoom = 1.0;
    let initialTouchAngle: number | null = null;
    let initialTouchRoll = 0;
    let lastSingleTouchX = 0;
    let lastSingleTouchY = 0;
    let lastTapTime = 0;

    const getRelativeCoords = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
        width: rect.width || 1,
        height: rect.height || 1
      };
    };

    const evaluateRotationDetent = (focalPoint: { x: number; y: number }, velocity: number) => {
      const totalDeg = Math.round(
        ((touchRotationTarget.current.y + touchRotationTarget.current.x) * 180) / Math.PI
      );
      if (Math.abs(totalDeg - lastDetentAngleDeg.current) >= 15) {
        lastDetentAngleDeg.current = totalDeg;
        triggerHapticFeedback('ROTATE_DETENT', Math.min(90, 35 + velocity * 2.2), focalPoint);
      }
      setRotationUI({
        yaw: Math.round(((touchRotationTarget.current.y * 180) / Math.PI) % 360),
        pitch: Math.round((touchRotationTarget.current.x * 180) / Math.PI),
        roll: Math.round(((touchRotationTarget.current.z * 180) / Math.PI) % 360)
      });
    };

    const evaluateZoomDetent = (rawZoom: number, focalPoint: { x: number; y: number }) => {
      const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, rawZoom));
      const hitBoundary = rawZoom < MIN_ZOOM || rawZoom > MAX_ZOOM;
      touchZoomTarget.current = clamped;
      gestureScaleFactor.current = clamped;
      setZoomLevelUI(Number(clamped.toFixed(2)));

      const currentZoomStep = Math.round(clamped * 10);
      if (hitBoundary) {
        triggerHapticFeedback('BOUNDARY_SNAP', 95, focalPoint);
      } else if (currentZoomStep !== lastDetentZoomStep.current) {
        lastDetentZoomStep.current = currentZoomStep;
        triggerHapticFeedback('PINCH_ZOOM', 65, focalPoint);
      }
    };

    // Touch Start: 1-finger orbit, 2-finger pinch-to-zoom & twist-to-rotate, double-tap reset
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        const rel = getRelativeCoords(t.clientX, t.clientY);
        const now = performance.now();

        // Double-tap resets 3D model zoom and orientation with haptic lock
        if (now - lastTapTime < 280) {
          e.preventDefault();
          handleResetTransform();
          lastTapTime = 0;
          return;
        }
        lastTapTime = now;

        isTouchInteracting.current = true;
        lastSingleTouchX = t.clientX;
        lastSingleTouchY = t.clientY;
        dragDistanceMoved = 0;
        wasDraggingRef.current = false;

        setTouchOverlay({
          active: true,
          touchCount: 1,
          centerX: rel.x,
          centerY: rel.y,
          p1: { x: rel.x, y: rel.y }
        });
      } else if (e.touches.length >= 2) {
        e.preventDefault();
        isTouchInteracting.current = true;
        wasDraggingRef.current = true;
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const p1 = getRelativeCoords(t1.clientX, t1.clientY);
        const p2 = getRelativeCoords(t2.clientX, t2.clientY);

        const dx = t2.clientX - t1.clientX;
        const dy = t2.clientY - t1.clientY;
        initialPinchDistance = Math.max(12, Math.hypot(dx, dy));
        initialPinchZoom = touchZoomTarget.current;
        initialTouchAngle = Math.atan2(dy, dx);
        initialTouchRoll = touchRotationTarget.current.z;

        const centerX = (p1.x + p2.x) / 2;
        const centerY = (p1.y + p2.y) / 2;

        setTouchOverlay({
          active: true,
          touchCount: 2,
          centerX,
          centerY,
          p1: { x: p1.x, y: p1.y },
          p2: { x: p2.x, y: p2.y }
        });
        triggerHapticFeedback('PINCH_ZOOM', 55, { x: centerX, y: centerY });
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1 && initialPinchDistance === null) {
        e.preventDefault();
        const t = e.touches[0];
        const dx = t.clientX - lastSingleTouchX;
        const dy = t.clientY - lastSingleTouchY;
        lastSingleTouchX = t.clientX;
        lastSingleTouchY = t.clientY;
        dragDistanceMoved += Math.hypot(dx, dy);
        if (dragDistanceMoved > 6) {
          wasDraggingRef.current = true;
        }

        const rel = getRelativeCoords(t.clientX, t.clientY);
        touchRotationTarget.current.y += (dx / rel.width) * Math.PI * 2.2;
        touchRotationTarget.current.x = THREE.MathUtils.clamp(
          touchRotationTarget.current.x + (dy / rel.height) * Math.PI * 1.6,
          -Math.PI * 0.65,
          Math.PI * 0.65
        );

        setTouchOverlay({
          active: true,
          touchCount: 1,
          centerX: rel.x,
          centerY: rel.y,
          p1: { x: rel.x, y: rel.y }
        });

        evaluateRotationDetent({ x: rel.x, y: rel.y }, Math.hypot(dx, dy));
      } else if (e.touches.length >= 2) {
        e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const p1 = getRelativeCoords(t1.clientX, t1.clientY);
        const p2 = getRelativeCoords(t2.clientX, t2.clientY);

        const dx = t2.clientX - t1.clientX;
        const dy = t2.clientY - t1.clientY;
        const currentDist = Math.max(12, Math.hypot(dx, dy));
        const currentAngle = Math.atan2(dy, dx);

        const centerX = (p1.x + p2.x) / 2;
        const centerY = (p1.y + p2.y) / 2;

        // 1. Pinch-to-Zoom calculation
        if (initialPinchDistance !== null) {
          const scaleRatio = currentDist / initialPinchDistance;
          const rawZoom = initialPinchZoom * scaleRatio;
          evaluateZoomDetent(rawZoom, { x: centerX, y: centerY });
        }

        // 2. Two-Finger Twist-to-Rotate Gimbal calculation
        if (initialTouchAngle !== null) {
          const angleDelta = currentAngle - initialTouchAngle;
          touchRotationTarget.current.z = initialTouchRoll - angleDelta;
          const rollDeg = Math.round(((touchRotationTarget.current.z * 180) / Math.PI) % 360);
          if (Math.abs(rollDeg - lastDetentAngleDeg.current) >= 12) {
            lastDetentAngleDeg.current = rollDeg;
            triggerHapticFeedback('TWIST_GIMBAL', 70, { x: centerX, y: centerY });
          }
          setRotationUI({
            yaw: Math.round(((touchRotationTarget.current.y * 180) / Math.PI) % 360),
            pitch: Math.round((touchRotationTarget.current.x * 180) / Math.PI),
            roll: rollDeg
          });
        }

        setTouchOverlay({
          active: true,
          touchCount: 2,
          centerX,
          centerY,
          p1: { x: p1.x, y: p1.y },
          p2: { x: p2.x, y: p2.y }
        });
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        isTouchInteracting.current = false;
        initialPinchDistance = null;
        initialTouchAngle = null;
        setTouchOverlay((prev) => ({ ...prev, active: false, touchCount: 0 }));
      } else if (e.touches.length === 1) {
        initialPinchDistance = null;
        initialTouchAngle = null;
        lastSingleTouchX = e.touches[0].clientX;
        lastSingleTouchY = e.touches[0].clientY;
        const rel = getRelativeCoords(e.touches[0].clientX, e.touches[0].clientY);
        setTouchOverlay({
          active: true,
          touchCount: 1,
          centerX: rel.x,
          centerY: rel.y,
          p1: { x: rel.x, y: rel.y }
        });
      }
    };

    // Desktop / Trackpad Pointer Drag & Pinch/Wheel Zoom Support
    const handleMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      isPointerDragging = true;
      isTouchInteracting.current = true;
      pointerStartX = e.clientX;
      pointerStartY = e.clientY;
      dragDistanceMoved = 0;
      wasDraggingRef.current = false;

      const rel = getRelativeCoords(e.clientX, e.clientY);
      setTouchOverlay({
        active: true,
        touchCount: 1,
        centerX: rel.x,
        centerY: rel.y,
        p1: { x: rel.x, y: rel.y }
      });
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rel = getRelativeCoords(e.clientX, e.clientY);
      if (isPointerDragging) {
        const dx = e.clientX - pointerStartX;
        const dy = e.clientY - pointerStartY;
        pointerStartX = e.clientX;
        pointerStartY = e.clientY;
        dragDistanceMoved += Math.hypot(dx, dy);
        if (dragDistanceMoved > 6) {
          wasDraggingRef.current = true;
        }

        touchRotationTarget.current.y += (dx / rel.width) * Math.PI * 2.1;
        touchRotationTarget.current.x = THREE.MathUtils.clamp(
          touchRotationTarget.current.x + (dy / rel.height) * Math.PI * 1.5,
          -Math.PI * 0.65,
          Math.PI * 0.65
        );

        setTouchOverlay({
          active: true,
          touchCount: 1,
          centerX: rel.x,
          centerY: rel.y,
          p1: { x: rel.x, y: rel.y }
        });

        evaluateRotationDetent({ x: rel.x, y: rel.y }, Math.hypot(dx, dy));
      }
    };

    const handleMouseUp = () => {
      if (!isPointerDragging) return;
      isPointerDragging = false;
      isTouchInteracting.current = false;
      setTouchOverlay((prev) => ({ ...prev, active: false, touchCount: 0 }));
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rel = getRelativeCoords(e.clientX, e.clientY);
      const zoomDelta = -e.deltaY * (e.ctrlKey ? 0.0045 : 0.0015);
      const rawZoom = touchZoomTarget.current + zoomDelta;
      evaluateZoomDetent(rawZoom, { x: rel.x, y: rel.y });
    };

    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvasEl.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvasEl.addEventListener('touchend', handleTouchEnd);
    canvasEl.addEventListener('touchcancel', handleTouchEnd);
    canvasEl.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    canvasEl.addEventListener('wheel', handleWheel, { passive: false });

    // Render & Animation Loop with Clock, Exponential Damping, and Software WebGL Guard
    const clock = new THREE.Clock();
    let frameId = 0;
    let smoothedRotX = 0;
    let smoothedRotY = 0;
    let smoothedRotZ = 0;
    let smoothedZoom = 1.0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Determine active rotation target (Camera Gesture vs Multi-Touch/Drag)
      const isCamGestureActive =
        streamRef.current !== null &&
        (gestureTargetRot.current.x !== 0 || gestureTargetRot.current.y !== 0);

      const targetX = isCamGestureActive
        ? gestureTargetRot.current.x
        : touchRotationTarget.current.x;
      const targetY = isCamGestureActive
        ? gestureTargetRot.current.y
        : touchRotationTarget.current.y;
      const targetZ = touchRotationTarget.current.z;

      smoothedRotX = THREE.MathUtils.damp(smoothedRotX, targetX, 9, dt);
      smoothedRotY = THREE.MathUtils.damp(smoothedRotY, targetY, 9, dt);
      smoothedRotZ = THREE.MathUtils.damp(smoothedRotZ, targetZ, 9, dt);

      const desiredZoom = isCamGestureActive
        ? gestureScaleFactor.current
        : touchZoomTarget.current;
      smoothedZoom = THREE.MathUtils.damp(smoothedZoom, desiredZoom, 10, dt);

      // Apply 3D rotation & pinch-to-zoom camera/group scaling
      jarvisGroup.rotation.y = smoothedRotY + elapsed * 0.15;
      jarvisGroup.rotation.x = smoothedRotX;
      jarvisGroup.rotation.z = smoothedRotZ;
      jarvisGroup.scale.setScalar(smoothedZoom);
      camera.position.z = THREE.MathUtils.damp(
        camera.position.z,
        5.0 / Math.pow(smoothedZoom, 0.35),
        8,
        dt
      );

      // Outer gimbal rotations accelerated slightly during touch interaction
      const spinBoost = isTouchInteracting.current ? 1.65 : 1.0;
      outerRingMesh.rotation.z = elapsed * 0.25 * spinBoost + smoothedRotZ * 0.5;
      outerRingMesh.rotation.y = elapsed * 0.12;

      midRingMesh.rotation.x = elapsed * 0.4 * spinBoost;
      midRingMesh.rotation.z = -elapsed * 0.3 - smoothedRotZ * 0.6;

      innerToroidMesh.rotation.y = -elapsed * 0.6 * spinBoost;
      innerToroidMesh.rotation.x = Math.sin(elapsed * 0.8) * 0.2;

      floorMesh.rotation.z = elapsed * 0.08 - smoothedRotY * 0.35;

      // Current State Color & Dynamics
      const curState = stateRef.current;
      const isAudio = audioActiveRef.current;

      let targetHex = 0x38bdf8;
      let corePulseScale = 1.0;
      let emissivePower = 2.0;

      if (curState === 'LISTENING') {
        targetHex = 0x10b981;
        emissivePower = 2.8;
        corePulseScale = 1.0 + Math.sin(elapsed * 6) * 0.08;
      } else if (curState === 'THINKING') {
        targetHex = 0x8b5cf6;
        emissivePower = 3.0;
        corePulseScale = 1.0 + Math.sin(elapsed * 8) * 0.12;
      } else if (curState === 'SPEAKING' || isAudio) {
        targetHex = 0x06b6d4;
        emissivePower = 3.5;
        corePulseScale = 1.0 + Math.abs(Math.sin(elapsed * 12)) * 0.18;
      } else if (curState === 'SATELLITE_UPLINK') {
        targetHex = 0xf59e0b;
        emissivePower = 3.2;
      } else if (curState === 'CODE_MODE') {
        targetHex = 0x0284c7;
        emissivePower = 2.6;
      } else if (curState === 'NEURAL_SYNC') {
        targetHex = 0xec4899;
        emissivePower = 3.4;
      }

      // Smooth color transitions using pre-allocated THREE.Color
      _currentColor.copy(coreCrystalMat.emissive);
      _targetColor.setHex(targetHex);
      _currentColor.lerp(_targetColor, 1 - Math.exp(-4 * dt));
      coreCrystalMat.emissive.copy(_currentColor);
      coreCrystalMat.emissiveIntensity = emissivePower + (isTouchInteracting.current ? 0.5 : 0);
      coreCrystalMesh.scale.setScalar(corePulseScale);

      outerCageMesh.rotation.y = -elapsed * 0.5;
      outerCageMesh.rotation.x = elapsed * 0.3;

      // Equalizer bars modulation
      eqBarMeshes.forEach((mesh, idx) => {
        let barHeight = 0.2;
        if (curState === 'SPEAKING' || isAudio) {
          barHeight = 0.2 + Math.abs(Math.sin(elapsed * 10 + idx * 0.8)) * 0.8;
        } else if (curState === 'THINKING' || isTouchInteracting.current) {
          barHeight = 0.22 + Math.abs(Math.sin(elapsed * 6 + idx * 0.5)) * 0.45;
        } else {
          barHeight = 0.15 + Math.sin(elapsed * 2 + idx * 0.4) * 0.1;
        }
        mesh.scale.y = Math.max(0.2, barHeight * 3);
        (mesh.material as THREE.MeshBasicMaterial).color.copy(_currentColor);
      });

      // Update particle positions
      const positions = particleGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        particleAngles[i] +=
          particleSpeeds[i] * dt * (curState === 'THINKING' || isTouchInteracting.current ? 2.2 : 1.0);
        const r = particleRadii[i];
        const a = particleAngles[i];
        positions[i * 3] = Math.cos(a) * r;
        positions[i * 3 + 2] = Math.sin(a) * r;
        positions[i * 3 + 1] += Math.sin(elapsed * 2 + i) * 0.003;
      }
      particleGeo.attributes.position.needsUpdate = true;
      (particleMat as THREE.PointsMaterial).color.copy(_currentColor);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      canvasEl.removeEventListener('touchstart', handleTouchStart);
      canvasEl.removeEventListener('touchmove', handleTouchMove);
      canvasEl.removeEventListener('touchend', handleTouchEnd);
      canvasEl.removeEventListener('touchcancel', handleTouchEnd);
      canvasEl.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      canvasEl.removeEventListener('wheel', handleWheel);

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }

      envTexture.dispose();
      outerRingGeo.dispose();
      midRingGeo.dispose();
      pivotGeo.dispose();
      innerToroidGeo.dispose();
      coreCrystalGeo.dispose();
      outerCageGeo.dispose();
      particleGeo.dispose();
      floorGeo.dispose();
      eqBarMeshes.forEach((b) => b.geometry.dispose());

      outerRingMat.dispose();
      midRingMat.dispose();
      pivotMat.dispose();
      innerToroidMat.dispose();
      coreCrystalMat.dispose();
      outerCageMat.dispose();
      particleMat.dispose();
      floorMat.dispose();
      floorTexture.dispose();
      eqBarMeshes.forEach((b) => (b.material as THREE.Material).dispose());

      renderer.dispose();
    };
  }, [handleResetTransform, triggerHapticFeedback]);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (gestureAnimRef.current) {
        cancelAnimationFrame(gestureAnimRef.current);
      }
    };
  }, []);

  // Determine CSS haptic animation class on the viewport shell
  const hapticViewportClass =
    hapticEvent === 'BOUNDARY_SNAP'
      ? 'haptic-snap-boundary border-amber-400/60 shadow-[inset_0_0_28px_rgba(245,158,11,0.3)]'
      : hapticEvent !== 'IDLE'
      ? 'haptic-pulse-detent border-sky-400/50 shadow-[inset_0_0_24px_rgba(56,189,248,0.25)]'
      : 'border-white/[0.06]';

  const hapticBadgeLabel: Record<HapticEventType, string> = {
    IDLE: 'TACTILE STANDBY',
    ROTATE_DETENT: '15° ORBIT DETENT PULSE',
    PINCH_ZOOM: 'PINCH SCALE DETENT',
    TWIST_GIMBAL: 'GIMBAL ROLL TORQUE',
    BOUNDARY_SNAP: 'LIMIT STOP SNAP',
    RESET_LOCK: 'ZERO-AXIS LOCK'
  };

  return (
    <div
      className={`haptic-viewport-shell relative w-full h-[400px] flex items-center justify-center select-none group bg-[#090d16] rounded-xl overflow-hidden border ${hapticViewportClass}`}
    >
      {/* 3D WebGL Canvas Viewport */}
      <div
        ref={containerRef}
        onClick={() => {
          if (wasDraggingRef.current) {
            wasDraggingRef.current = false;
            return;
          }
          onCoreClick?.();
        }}
        className="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing bg-[#090d16] rounded-xl overflow-hidden"
        title="Drag or touch with 1 finger to rotate 3D core, pinch with 2 fingers or scroll to zoom, double-tap to reset"
      />

      {/* Real-Time CSS Haptic Shockwave Ripples at Touch / Pinch Focal Points */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
        {hapticRipples.map((ripple) => (
          <div
            key={ripple.id}
            style={{ left: `${ripple.x}px`, top: `${ripple.y}px` }}
            className={`haptic-ripple-ring absolute w-20 h-20 rounded-full border-2 ${
              ripple.kind === 'BOUNDARY_SNAP'
                ? 'border-amber-400/80 shadow-[0_0_20px_rgba(245,158,11,0.55)]'
                : ripple.kind === 'RESET_LOCK'
                ? 'border-emerald-400/80 shadow-[0_0_20px_rgba(16,185,129,0.55)]'
                : 'border-sky-400/80 shadow-[0_0_18px_rgba(56,189,248,0.5)]'
            }`}
          />
        ))}

        {/* Active Touch / Pinch Vector Reticle Overlay */}
        {touchOverlay.active && (
          <>
            {touchOverlay.touchCount === 2 && touchOverlay.p1 && touchOverlay.p2 && (
              <svg className="absolute inset-0 w-full h-full">
                <line
                  x1={touchOverlay.p1.x}
                  y1={touchOverlay.p1.y}
                  x2={touchOverlay.p2.x}
                  y2={touchOverlay.p2.y}
                  stroke="rgba(56, 189, 248, 0.65)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <circle
                  cx={touchOverlay.p1.x}
                  cy={touchOverlay.p1.y}
                  r="14"
                  fill="rgba(56, 189, 248, 0.12)"
                  stroke="rgba(56, 189, 248, 0.8)"
                  strokeWidth="1.5"
                />
                <circle
                  cx={touchOverlay.p2.x}
                  cy={touchOverlay.p2.y}
                  r="14"
                  fill="rgba(56, 189, 248, 0.12)"
                  stroke="rgba(56, 189, 248, 0.8)"
                  strokeWidth="1.5"
                />
              </svg>
            )}
            <div
              style={{
                left: `${touchOverlay.centerX}px`,
                top: `${touchOverlay.centerY}px`,
                transform: `translate(-50%, -50%) scale(${0.9 + (zoomLevelUI - 1) * 0.25})`
              }}
              className="absolute w-11 h-11 rounded-full border border-sky-400/70 bg-sky-500/10 flex items-center justify-center transition-transform duration-150 ease-out"
            >
              <div className="w-2 h-2 rounded-full bg-sky-300" />
            </div>
          </>
        )}
      </div>

      {/* Hidden native video stream element for camera input */}
      <video ref={videoRef} playsInline muted className="hidden" />

      {/* Top Left: Core Matrix Status & Live 3D Orientation / Zoom Telemetry */}
      <div className="absolute top-3.5 left-3.5 z-10 pointer-events-none flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400" />
          <span className="text-xs uppercase tracking-widest text-cyan-300 font-mono-code font-semibold">
            CORE MATRIX: {state}
          </span>
        </div>
        <span className="text-[10px] text-slate-400 font-mono-code">
          QUANTUM ARC REACTOR v4.8 | TOUCH &amp; PINCH GYRO
        </span>

        {/* Real-Time Haptic Feedback & Orientation Telemetry Pill */}
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 bg-slate-950/90 border border-white/10 rounded-lg px-2.5 py-1 text-[10px] font-mono-code">
          <span className="text-sky-300 font-semibold">ZOOM {zoomLevelUI.toFixed(2)}x</span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-300">
            YAW {rotationUI.yaw}° · PITCH {rotationUI.pitch}° · ROLL {rotationUI.roll}°
          </span>
        </div>

        {/* Simulated Haptic Feedback Waveform Bar (CSS Transitions) */}
        <div className="flex items-center gap-2 bg-slate-950/90 border border-white/10 rounded-lg px-2.5 py-1 text-[9px] font-mono-code">
          <Vibrate
            className={`w-3 h-3 transition-transform duration-150 ${
              hapticIntensity > 0 ? 'text-amber-400 scale-110' : 'text-slate-500 scale-100'
            }`}
          />
          <span
            className={`transition-colors duration-150 ${
              hapticEvent === 'BOUNDARY_SNAP'
                ? 'text-amber-300 font-semibold'
                : hapticIntensity > 0
                ? 'text-cyan-300 font-semibold'
                : 'text-slate-400'
            }`}
          >
            {hapticBadgeLabel[hapticEvent]}
          </span>
          <div className="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              style={{ width: `${hapticIntensity}%` }}
              className={`h-full rounded-full transition-all duration-150 ease-out ${
                hapticEvent === 'BOUNDARY_SNAP'
                  ? 'bg-amber-400'
                  : hapticEvent === 'RESET_LOCK'
                  ? 'bg-emerald-400'
                  : 'bg-sky-400'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Top Right: Gesture Camera Control Toggle & Live PIP Preview */}
      <div className="absolute top-3.5 right-3.5 z-20 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setShowSettingsModal(true);
              jarvisAudio.playSound('blip');
            }}
            className="p-1.5 rounded-xl border border-slate-700 bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
            title="Configure Gesture Mapping & Adaptive Voice Tone"
          >
            <Settings className="w-4 h-4 text-cyan-400" />
          </button>

          <button
            onClick={toggleCamera}
            className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-mono-code transition-all flex items-center gap-1.5 shadow-lg ${
              isCameraActive
                ? 'bg-cyan-950/90 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(56,189,248,0.3)]'
                : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:text-white hover:border-slate-600'
            }`}
            title="Toggle camera-based hand gesture tracking to rotate and manipulate the 3D hologram"
          >
            {isCameraActive ? (
              <Camera className="w-3.5 h-3.5 text-cyan-400" />
            ) : (
              <CameraOff className="w-3.5 h-3.5" />
            )}
            <span>{isCameraActive ? 'CAM GESTURE: ON' : 'CAM GESTURES'}</span>
          </button>
        </div>

        {/* Live Camera PIP HUD Window when gesture tracking is active */}
        {isCameraActive && (
          <div className="w-44 aspect-[4/3] rounded-xl bg-slate-950/95 border border-cyan-400/50 overflow-hidden shadow-[0_0_20px_rgba(56,189,248,0.25)] relative flex flex-col justify-between">
            <canvas ref={canvasRef} width={160} height={120} className="w-full h-full object-cover" />

            <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between text-[9px] font-mono-code bg-slate-950/85 px-2 py-0.5 rounded border border-cyan-500/30">
              <span className="text-cyan-300 font-bold flex items-center gap-1">
                <Hand className="w-2.5 h-2.5" />
                {handDetected ? currentGesture : 'LOOKING FOR HAND'}
              </span>
              <span className={`w-1.5 h-1.5 rounded-full ${handDetected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            </div>

            <div className="absolute bottom-1 left-1.5 right-1.5 text-[8px] font-mono-code text-cyan-400/80 bg-slate-950/85 px-1.5 py-0.5 rounded text-center">
              MASTER LEO (ADWAITH DAS) BIOMETRIC LINK
            </div>
          </div>
        )}

        {cameraError && (
          <div className="max-w-[260px] p-2 rounded-lg bg-slate-900/95 border border-slate-700/80 text-[10px] font-mono-code text-slate-300 flex items-start justify-between gap-1.5 shadow-lg">
            <div className="flex items-start gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
            <button
              onClick={() => setCameraError(null)}
              className="text-slate-400 hover:text-white p-0.5 shrink-0"
              title="Dismiss"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Center: Unified Touch Gesture & Haptic Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950/90 border border-white/10 shadow-xl font-mono-code text-[10px]">
        <button
          type="button"
          onClick={() => handleManualZoomStep(-0.15)}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-slate-200 active:scale-95 transition-all"
          title="Pinch Out / Zoom Out (-0.15x) with Haptic Detent"
        >
          <ZoomOut className="w-3.5 h-3.5 text-sky-400" />
          <span className="hidden sm:inline">Pinch -</span>
        </button>

        <button
          type="button"
          onClick={() => handleManualZoomStep(0.15)}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-slate-200 active:scale-95 transition-all"
          title="Pinch In / Zoom In (+0.15x) with Haptic Detent"
        >
          <ZoomIn className="w-3.5 h-3.5 text-sky-400" />
          <span className="hidden sm:inline">Pinch +</span>
        </button>

        <button
          type="button"
          onClick={handleManualRotateStep}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-slate-200 active:scale-95 transition-all"
          title="Rotate 3D Gimbal +30° with Haptic Detent Pulse"
        >
          <Compass className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Orbit +30°</span>
        </button>

        <button
          type="button"
          onClick={handleResetTransform}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 active:scale-95 transition-all"
          title="Reset 3D Zoom & Orientation (or Double-Tap Model)"
        >
          <RotateCcw className="w-3.5 h-3.5 text-sky-300" />
          <span>Reset</span>
        </button>
      </div>

      {/* Camera Gesture Status Banner when active */}
      {isCameraActive && handDetected && (
        <div className="absolute bottom-14 z-10 pointer-events-none bg-slate-950/90 border border-cyan-500/40 rounded-lg px-3 py-1 text-[10px] font-mono-code text-cyan-300 flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>
            {currentGesture === 'PINCH_CONTRACT' && 'GESTURE: PINCH (COMPRESSING ARC REACTOR)'}
            {currentGesture === 'PALM_EXPAND' && 'GESTURE: OPEN PALM (EXPANDING PARTICLE FIELD)'}
            {currentGesture === 'SWIPE_CYCLE' && 'GESTURE: SWIPE (CYCLED OPERATIONAL MODE)'}
            {currentGesture === 'ROTATE' && `HAND ROTATION: [${handCoords?.x}, ${handCoords?.y}]`}
          </span>
        </div>
      )}

      {/* HologramCore Settings Modal: Custom Gesture Mapping & Adaptive Voice Tone */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-fadeIn">
          <div className="max-w-md w-full clean-panel p-5 rounded-2xl bg-[#0c121e] border border-cyan-500/40 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <h3 className="font-bold text-white text-sm">HologramCore &amp; Voice Tone Settings</h3>
              </div>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Gesture Mapping Section */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-cyan-300 block">
                Custom Hand Gesture Mapping
              </span>
              <p className="text-[11px] text-slate-400">
                Map recognized camera/sensor finger patterns to Sovereign master directives.
              </p>

              <div className="space-y-2 pt-1 font-mono-code text-[11px]">
                <div className="p-2 rounded-lg bg-black/40 border border-white/[0.06] flex items-center justify-between">
                  <span className="text-slate-300">Pinch &amp; Hold:</span>
                  <select
                    value={gestureMappings.PINCH}
                    onChange={(e) => setGestureMappings((prev) => ({ ...prev, PINCH: e.target.value }))}
                    className="bg-slate-900 border border-white/20 rounded px-2 py-1 text-cyan-300 text-[10px]"
                  >
                    <option value="Compress Core & Mute Audio">Compress Core &amp; Mute All Audio</option>
                    <option value="Cycle State">Cycle Operational State</option>
                    <option value="Deploy Deep Sleep Protocol">Deploy Deep Sleep Protocol</option>
                  </select>
                </div>

                <div className="p-2 rounded-lg bg-black/40 border border-white/[0.06] flex items-center justify-between">
                  <span className="text-slate-300">Open Palm Spread:</span>
                  <select
                    value={gestureMappings.PALM}
                    onChange={(e) => setGestureMappings((prev) => ({ ...prev, PALM: e.target.value }))}
                    className="bg-slate-900 border border-white/20 rounded px-2 py-1 text-cyan-300 text-[10px]"
                  >
                    <option value="Expand Holographic Mesh">Expand Holographic Mesh</option>
                    <option value="Maximize Telemetry HUD">Maximize Telemetry HUD</option>
                    <option value="Reset Orientation">Reset Arc Orientation</option>
                  </select>
                </div>

                <div className="p-2 rounded-lg bg-black/40 border border-white/[0.06] flex items-center justify-between">
                  <span className="text-slate-300">Horizontal Swipe:</span>
                  <select
                    value={gestureMappings.SWIPE}
                    onChange={(e) => setGestureMappings((prev) => ({ ...prev, SWIPE: e.target.value }))}
                    className="bg-slate-900 border border-white/20 rounded px-2 py-1 text-cyan-300 text-[10px]"
                  >
                    <option value="Cycle Operational Mode">Cycle Mode (Code, Sat, Neuro)</option>
                    <option value="Deploy Deep Sleep Protocol">Deploy Deep Sleep Protocol</option>
                    <option value="Engage Passkey Sync">Engage Biometric Passkey Sync</option>
                  </select>
                </div>

                <div className="p-2 rounded-lg bg-black/40 border border-white/[0.06] flex items-center justify-between">
                  <span className="text-slate-300">Closed Fist:</span>
                  <select
                    value={gestureMappings.FIST}
                    onChange={(e) => setGestureMappings((prev) => ({ ...prev, FIST: e.target.value }))}
                    className="bg-slate-900 border border-white/20 rounded px-2 py-1 text-cyan-300 text-[10px]"
                  >
                    <option value="Deploy Deep Sleep Protocol">Deploy Deep Sleep Protocol</option>
                    <option value="Air-Gap Workstations">Air-Gap ThinkPad &amp; HP Laptop</option>
                    <option value="Engage Sovereign Lockdown">Engage Sovereign Lockdown</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Adaptive Voice Tone Section */}
            <div className="space-y-2 pt-2 border-t border-white/[0.08]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-cyan-300">
                  Adaptive Voice Tone (JARVIS Speech)
                </span>
                <button
                  onClick={() => {
                    setVoiceToneConfig((prev) => ({
                      ...prev,
                      autoSyncWithEmotion: !prev.autoSyncWithEmotion
                    }));
                    jarvisAudio.playSound('blip');
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                    voiceToneConfig.autoSyncWithEmotion
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                      : 'bg-white/[0.05] text-slate-400'
                  }`}
                >
                  {voiceToneConfig.autoSyncWithEmotion ? 'AUTO-SYNC ACTIVE' : 'MANUAL'}
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                Dynamically tunes vocal pitch and speed to match Master Leo&apos;s emotional state
                (Alpha/Theta vs Beta/Gamma).
              </p>

              <div className="space-y-2 pt-1 font-mono-code text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Vocal Pitch ({voiceToneConfig.pitch}x):</span>
                  <input
                    type="range"
                    min="0.8"
                    max="1.3"
                    step="0.05"
                    value={voiceToneConfig.pitch}
                    onChange={(e) => {
                      const p = Number(e.target.value);
                      setVoiceToneConfig((prev) => ({ ...prev, pitch: p }));
                      jarvisAudio.setVoiceParams(p, voiceToneConfig.speed);
                    }}
                    className="w-32 accent-cyan-400"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Speech Speed ({voiceToneConfig.speed}x):</span>
                  <input
                    type="range"
                    min="0.8"
                    max="1.4"
                    step="0.05"
                    value={voiceToneConfig.speed}
                    onChange={(e) => {
                      const s = Number(e.target.value);
                      setVoiceToneConfig((prev) => ({ ...prev, speed: s }));
                      jarvisAudio.setVoiceParams(voiceToneConfig.pitch, s);
                    }}
                    className="w-32 accent-cyan-400"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <button
                  onClick={() => {
                    jarvisAudio.setVoiceParams(voiceToneConfig.pitch, voiceToneConfig.speed);
                    jarvisAudio.speakJarvis(
                      'Adaptive voice harmonics calibrated for Master Leo. Pitch and pacing synchronized with your cognitive state, sir.'
                    );
                  }}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-500/30 text-cyan-300 text-[11px] font-mono-code"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Test Vocal Tone</span>
                </button>

                <button
                  onClick={() => setShowSettingsModal(false)}
                  className="px-3.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md"
                >
                  Save Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
