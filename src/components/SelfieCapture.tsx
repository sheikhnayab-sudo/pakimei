import React, { useEffect, useRef, useState, useCallback } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { Camera, Check, Loader2, RefreshCw, AlertCircle, X } from 'lucide-react';

const WASM_BASE_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';
const MODEL_ASSET_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

type OvalState = 'idle' | 'adjust' | 'ready' | 'captured';

interface GuidanceText {
  en: string;
  ur: string;
}

interface SelfieCaptureProps {
  onCapture: (file: File | null) => void;
}

const getBlendshapeScore = (
  categories: Array<{ categoryName: string; score: number }> | undefined,
  name: string
): number => {
  if (!categories) return 0;
  const item = categories.find((c) => c.categoryName === name);
  return item ? item.score : 0;
};

const SelfieCapture: React.FC<SelfieCaptureProps> = ({ onCapture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement>(null);
  const lightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const isCapturingRef = useRef(false);
  const isMountedRef = useRef(true);
  const capturedUrlRef = useRef<string | null>(null);
  const lastVideoTimeRef = useRef(-1);

  // Liveness state stored in refs to avoid frame-by-frame React re-renders
  const blinkStateRef = useRef({
    hasSeenOpen: false,
    closedAt: 0,
    hasBlinked: false,
    openFramesAfterBlink: 0,
  });

  const [cameraOpen, setCameraOpen] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [ovalState, setOvalState] = useState<OvalState>('idle');
  const [errorMsg, setErrorMsg] = useState<GuidanceText | null>(null);
  const [guidance, setGuidance] = useState<GuidanceText>({
    en: 'Tap below to open the front camera.',
    ur: 'Front camera kholne ke liye neeche button dabayein.',
  });

  const lastGuidanceKeyRef = useRef('');

  const updateGuidance = useCallback((next: GuidanceText, nextOval: OvalState) => {
    const key = `${nextOval}:${next.en}`;
    if (lastGuidanceKeyRef.current !== key) {
      lastGuidanceKeyRef.current = key;
      setGuidance(next);
      setOvalState(nextOval);
    }
  }, []);

  const stopStreamAndLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const closeCamera = useCallback(() => {
    stopStreamAndLoop();
    setCameraOpen(false);
    setInitializing(false);
    isCapturingRef.current = false;
    lastVideoTimeRef.current = -1;
    blinkStateRef.current = {
      hasSeenOpen: false,
      closedAt: 0,
      hasBlinked: false,
      openFramesAfterBlink: 0,
    };
  }, [stopStreamAndLoop]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopStreamAndLoop();
      if (landmarkerRef.current) {
        try {
          landmarkerRef.current.close();
        } catch {
          // ignore close errors
        }
        landmarkerRef.current = null;
      }
      if (capturedUrlRef.current) {
        URL.revokeObjectURL(capturedUrlRef.current);
        capturedUrlRef.current = null;
      }
    };
  }, [stopStreamAndLoop]);

  const loadFaceLandmarker = useCallback(async (): Promise<FaceLandmarker> => {
    if (landmarkerRef.current) return landmarkerRef.current;

    const vision = await FilesetResolver.forVisionTasks(WASM_BASE_URL);

    try {
      const gpuLandmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_ASSET_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numFaces: 2,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: false,
      });
      landmarkerRef.current = gpuLandmarker;
      return gpuLandmarker;
    } catch {
      const cpuLandmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_ASSET_URL,
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numFaces: 2,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: false,
      });
      landmarkerRef.current = cpuLandmarker;
      return cpuLandmarker;
    }
  }, []);

  const requestFrontCamera = useCallback(async (): Promise<MediaStream> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw Object.assign(new Error('Camera API not supported'), { name: 'NotSupportedError' });
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { exact: 'user' },
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
    } catch (err: any) {
      if (err?.name === 'OverconstrainedError' || err?.name === 'ConstraintNotSatisfiedError') {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });
      } else {
        throw err;
      }
    }

    const track = stream.getVideoTracks()[0];
    const facing = track?.getSettings?.().facingMode;
    if (facing === 'environment') {
      stream.getTracks().forEach((t) => t.stop());
      throw Object.assign(new Error('Rear camera blocked'), { name: 'FrontCameraRequiredError' });
    }

    return stream;
  }, []);

  const mapStartError = (err: any, stage: 'camera' | 'model'): GuidanceText => {
    if (stage === 'model') {
      return {
        en: 'Could not load face detection model. Check your internet and retry.',
        ur: 'Face detection model load nahi hua. Internet check karein aur dobara koshish karein.',
      };
    }

    switch (err?.name) {
      case 'NotAllowedError':
      case 'PermissionDeniedError':
        return {
          en: 'Camera permission denied. Allow camera access in browser settings and retry.',
          ur: 'Camera permission band hai. Browser settings mein camera allow karke dobara try karein.',
        };
      case 'NotFoundError':
      case 'DevicesNotFoundError':
      case 'OverconstrainedError':
      case 'FrontCameraRequiredError':
        return {
          en: 'Front camera not found. A working front camera is required for a Live Selfie.',
          ur: 'Front camera nahi mila. Live Selfie ke liye front camera hona zaroori hai.',
        };
      case 'NotReadableError':
      case 'TrackStartError':
        return {
          en: 'Camera is busy in another app. Close it and try again.',
          ur: 'Camera kisi aur app mein chal raha hai. Usay band karke dobara try karein.',
        };
      case 'NotSupportedError':
        return {
          en: 'Your browser does not support live camera capture. Use Chrome or Safari on HTTPS.',
          ur: 'Aapka browser live camera support nahi karta. Chrome ya Safari (HTTPS) use karein.',
        };
      default:
        return {
          en: 'Could not open the front camera. Please try again.',
          ur: 'Front camera nahi khul saka. Dobara koshish karein.',
        };
    }
  };

  const measureFaceBrightness = useCallback(
    (
      video: HTMLVideoElement,
      minX: number,
      minY: number,
      maxX: number,
      maxY: number
    ): number => {
      if (!lightCanvasRef.current) {
        lightCanvasRef.current = document.createElement('canvas');
      }
      const c = lightCanvasRef.current;
      const w = 120;
      const h = 90;
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return 0;

      ctx.drawImage(video, 0, 0, w, h);

      const x0 = Math.max(0, Math.floor(minX * w));
      const y0 = Math.max(0, Math.floor(minY * h));
      const rw = Math.max(4, Math.min(w - x0, Math.ceil((maxX - minX) * w)));
      const rh = Math.max(4, Math.min(h - y0, Math.ceil((maxY - minY) * h)));

      const { data } = ctx.getImageData(x0, y0, rw, rh);
      let sum = 0;
      const pixels = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }
      return pixels > 0 ? sum / pixels : 0;
    },
    []
  );

  const capturePhoto = useCallback(() => {
    if (isCapturingRef.current) return;
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    if (!video || !canvas || !video.videoWidth || !video.videoHeight) return;

    isCapturingRef.current = true;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      isCapturingRef.current = false;
      return;
    }

    // Mirror to match front-camera preview
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    canvas.toBlob(
      (blob) => {
        if (!isMountedRef.current) return;
        if (!blob) {
          isCapturingRef.current = false;
          setErrorMsg({
            en: 'Failed to save photo. Please retake.',
            ur: 'Tasveer save nahi ho saki. Dobara koshish karein.',
          });
          return;
        }

        if (capturedUrlRef.current) {
          URL.revokeObjectURL(capturedUrlRef.current);
        }
        const previewUrl = URL.createObjectURL(blob);
        capturedUrlRef.current = previewUrl;

        const file = new File([blob], `live_selfie_${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });

        stopStreamAndLoop();
        setCameraOpen(false);
        setInitializing(false);
        setCapturedUrl(previewUrl);
        updateGuidance(
          { en: 'Live Selfie captured.', ur: 'Live Selfie capture ho gayi.' },
          'captured'
        );
        onCapture(file);
      },
      'image/jpeg',
      0.88
    );
  }, [onCapture, stopStreamAndLoop, updateGuidance]);

  const startDetectionLoop = useCallback(() => {
    const runFrame = () => {
      if (!isMountedRef.current || isCapturingRef.current) return;

      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (!video || !landmarker || !streamRef.current) {
        return;
      }

      if (video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = video.currentTime;
        const nowMs = performance.now();

        let result;
        try {
          result = landmarker.detectForVideo(video, nowMs);
        } catch {
          rafRef.current = requestAnimationFrame(runFrame);
          return;
        }

        const faceCount = result.faceLandmarks?.length ?? 0;

        const resetBlink = () => {
          blinkStateRef.current = {
            hasSeenOpen: false,
            closedAt: 0,
            hasBlinked: false,
            openFramesAfterBlink: 0,
          };
        };

        if (faceCount === 0) {
          resetBlink();
          updateGuidance(
            {
              en: 'No face detected. Place your face inside the oval.',
              ur: 'Chehra nazar nahi aa raha. Apna chehra oval ke andar rakhein.',
            },
            'idle'
          );
          rafRef.current = requestAnimationFrame(runFrame);
          return;
        }

        if (faceCount > 1) {
          resetBlink();
          updateGuidance(
            {
              en: 'Multiple faces detected. Only one person allowed.',
              ur: 'Ek se zyada chehre nazar aa rahe hain. Sirf ek chehra rakhein.',
            },
            'adjust'
          );
          rafRef.current = requestAnimationFrame(runFrame);
          return;
        }

        // Compute normalized face bounding box
        const landmarks = result.faceLandmarks[0];
        let minX = 1;
        let maxX = 0;
        let minY = 1;
        let maxY = 0;
        for (const pt of landmarks) {
          if (pt.x < minX) minX = pt.x;
          if (pt.x > maxX) maxX = pt.x;
          if (pt.y < minY) minY = pt.y;
          if (pt.y > maxY) maxY = pt.y;
        }

        const faceW = maxX - minX;
        const faceH = maxY - minY;
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;

        // Size check
        if (faceH < 0.34 || faceW < 0.22) {
          resetBlink();
          updateGuidance(
            {
              en: 'Move closer to the camera.',
              ur: 'Camera ke thora qareeb aayein.',
            },
            'adjust'
          );
          rafRef.current = requestAnimationFrame(runFrame);
          return;
        }

        if (faceH > 0.84) {
          resetBlink();
          updateGuidance(
            {
              en: 'Move slightly back from the camera.',
              ur: 'Camera se thora peeche hatain.',
            },
            'adjust'
          );
          rafRef.current = requestAnimationFrame(runFrame);
          return;
        }

        // Center check (symmetric around 0.5 for mirrored preview)
        if (Math.abs(cx - 0.5) > 0.14 || Math.abs(cy - 0.5) > 0.14) {
          resetBlink();
          updateGuidance(
            {
              en: 'Center your face inside the oval.',
              ur: 'Apna chehra oval ke bilkul darmiyan mein rakhein.',
            },
            'adjust'
          );
          rafRef.current = requestAnimationFrame(runFrame);
          return;
        }

        // Lighting check on face bounding box
        const brightness = measureFaceBrightness(video, minX, minY, maxX, maxY);
        if (brightness < 55) {
          resetBlink();
          updateGuidance(
            {
              en: 'Too dark. Move to a brighter place.',
              ur: 'Roshni kam hai. Kisi roshan jagah par aayein.',
            },
            'adjust'
          );
          rafRef.current = requestAnimationFrame(runFrame);
          return;
        }

        if (brightness > 235) {
          resetBlink();
          updateGuidance(
            {
              en: 'Too bright. Avoid direct glare on your face.',
              ur: 'Roshni bohat tez hai. Seedhi light se thora hatain.',
            },
            'adjust'
          );
          rafRef.current = requestAnimationFrame(runFrame);
          return;
        }

        // Face position & lighting are valid -> border turns green!
        const blendshapes = result.faceBlendshapes?.[0]?.categories;
        const blinkLeft = getBlendshapeScore(blendshapes, 'eyeBlinkLeft');
        const blinkRight = getBlendshapeScore(blendshapes, 'eyeBlinkRight');
        const avgBlink = (blinkLeft + blinkRight) / 2;

        const state = blinkStateRef.current;

        if (!state.hasBlinked) {
          if (!state.hasSeenOpen && blinkLeft < 0.3 && blinkRight < 0.3) {
            state.hasSeenOpen = true;
          }

          if (state.hasSeenOpen) {
            if (state.closedAt === 0 && (avgBlink >= 0.45 || (blinkLeft >= 0.42 && blinkRight >= 0.42))) {
              state.closedAt = nowMs;
            } else if (state.closedAt > 0) {
              const elapsed = nowMs - state.closedAt;
              if (elapsed > 1500) {
                // Eyes stayed closed too long; restart blink window
                state.closedAt = 0;
              } else if (elapsed >= 60 && blinkLeft < 0.26 && blinkRight < 0.26) {
                state.hasBlinked = true;
                state.openFramesAfterBlink = 0;
              }
            }
          }

          updateGuidance(
            {
              en: 'Great! Now blink once and keep your eyes open.',
              ur: 'Shabash! Ab ek martaba aankhein jhapkein (blink karein).',
            },
            'ready'
          );
        } else {
          // Wait for steady open eyes before auto-capture
          if (blinkLeft < 0.24 && blinkRight < 0.24) {
            state.openFramesAfterBlink += 1;
            updateGuidance(
              {
                en: 'Hold still with eyes open… capturing.',
                ur: 'Aankhein khuli rakh kar seedha dekhein… photo li ja rahi hai.',
              },
              'ready'
            );

            if (state.openFramesAfterBlink >= 4) {
              capturePhoto();
              return;
            }
          } else {
            state.openFramesAfterBlink = 0;
            updateGuidance(
              {
                en: 'Open your eyes to capture your Live Selfie.',
                ur: 'Photo ke liye aankhein khuli rakhein.',
              },
              'ready'
            );
          }
        }
      }

      rafRef.current = requestAnimationFrame(runFrame);
    };

    rafRef.current = requestAnimationFrame(runFrame);
  }, [capturePhoto, measureFaceBrightness, updateGuidance]);

  const openCamera = useCallback(async () => {
    setErrorMsg(null);
    setInitializing(true);
    setCameraOpen(true);
    lastGuidanceKeyRef.current = '';
    lastVideoTimeRef.current = -1;
    isCapturingRef.current = false;
    blinkStateRef.current = {
      hasSeenOpen: false,
      closedAt: 0,
      hasBlinked: false,
      openFramesAfterBlink: 0,
    };

    updateGuidance(
      {
        en: 'Starting front camera & face detection…',
        ur: 'Front camera aur face detection start ho raha hai…',
      },
      'idle'
    );

    let stream: MediaStream;
    try {
      stream = await requestFrontCamera();
    } catch (err) {
      if (!isMountedRef.current) return;
      setCameraOpen(false);
      setInitializing(false);
      setErrorMsg(mapStartError(err, 'camera'));
      return;
    }

    if (!isMountedRef.current) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }

    streamRef.current = stream;

    try {
      await loadFaceLandmarker();
    } catch (err) {
      if (!isMountedRef.current) return;
      stopStreamAndLoop();
      setCameraOpen(false);
      setInitializing(false);
      setErrorMsg(mapStartError(err, 'model'));
      return;
    }

    if (!isMountedRef.current) return;

    const video = videoRef.current;
    if (!video) {
      stopStreamAndLoop();
      setCameraOpen(false);
      setInitializing(false);
      setErrorMsg(mapStartError(null, 'camera'));
      return;
    }

    try {
      video.srcObject = stream;
      await video.play();
    } catch (err) {
      if (!isMountedRef.current) return;
      stopStreamAndLoop();
      setCameraOpen(false);
      setInitializing(false);
      setErrorMsg(mapStartError(err, 'camera'));
      return;
    }

    setInitializing(false);
    updateGuidance(
      {
        en: 'Place your face inside the oval.',
        ur: 'Apna chehra oval ke andar rakhein.',
      },
      'idle'
    );
    startDetectionLoop();
  }, [loadFaceLandmarker, requestFrontCamera, startDetectionLoop, stopStreamAndLoop, updateGuidance]);

  const handleRetake = useCallback(() => {
    if (capturedUrlRef.current) {
      URL.revokeObjectURL(capturedUrlRef.current);
      capturedUrlRef.current = null;
    }
    setCapturedUrl(null);
    onCapture(null);
    openCamera();
  }, [onCapture, openCamera]);

  const ovalStroke =
    ovalState === 'ready'
      ? '#22c55e'
      : ovalState === 'adjust'
      ? '#f59e0b'
      : 'rgba(255, 255, 255, 0.72)';

  return (
    <div className="space-y-4">
      {/* Header / Instructions */}
      <div className="rounded-xl border border-pak-teal/25 bg-pak-teal/10 px-4 py-3 text-xs leading-relaxed text-[var(--color-pak-text)]">
        <div className="font-black uppercase tracking-wider text-pak-teal mb-1">
          Live Selfie
        </div>
        <p className="opacity-90">
          Front camera only — no gallery upload. / Sirf front camera se live selfie lein, gallery upload nahi hogi.
        </p>
        <p className="opacity-90">
          Keep one well-lit face centered in the oval and blink once. / Roshan jagah par ek chehra oval ke darmiyan mein rakh kar ek baar blink karein.
        </p>
      </div>

      {/* Error Message */}
      {errorMsg && (
        <div className="rounded-2xl border border-pak-red/40 bg-pak-red/10 p-4 text-center space-y-3">
          <AlertCircle className="mx-auto text-pak-red" size={28} />
          <div className="space-y-1">
            <p className="text-sm font-bold text-white">{errorMsg.en}</p>
            <p className="text-xs text-white/75">{errorMsg.ur}</p>
          </div>
          <button
            type="button"
            onClick={openCamera}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-5 py-2.5 text-xs font-black uppercase tracking-widest text-white transition-all cursor-pointer"
          >
            <RefreshCw size={14} /> Try Again / Dobara Koshish
          </button>
        </div>
      )}

      {/* Initial Open Camera Button */}
      {!cameraOpen && !capturedUrl && (
        <button
          onClick={openCamera}
          type="button"
          className="flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-pak-teal/30 bg-pak-teal/5 p-10 cursor-pointer transition-all hover:bg-pak-teal/10 hover:border-pak-teal/60 w-full group"
        >
          <div className="rounded-full bg-pak-teal/15 p-5 text-pak-teal group-hover:scale-105 transition-transform">
            <Camera size={38} />
          </div>
          <div className="text-center font-black text-white px-5 py-2.5 bg-pak-teal text-xs uppercase tracking-[0.2em] rounded-lg">
            Open Live Selfie Camera
          </div>
        </button>
      )}

      {/* Live Camera with Professional Oval Guide */}
      {cameraOpen && (
        <div className="mx-auto max-w-sm space-y-3">
          <div className="relative overflow-hidden rounded-3xl bg-slate-950 border border-white/15 shadow-2xl aspect-[3/4]">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover"
              style={{ transform: 'scaleX(-1)' }}
            />

            {/* Dark outer overlay + crisp oval guide */}
            <svg
              viewBox="0 0 300 400"
              preserveAspectRatio="xMidYMid slice"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                <mask id="live-selfie-oval-mask">
                  <rect width="300" height="400" fill="white" />
                  <ellipse cx="150" cy="185" rx="96" ry="128" fill="black" />
                </mask>
              </defs>
              <rect
                width="300"
                height="400"
                fill="rgba(2, 6, 23, 0.74)"
                mask="url(#live-selfie-oval-mask)"
              />
              <ellipse
                cx="150"
                cy="185"
                rx="96"
                ry="128"
                fill="none"
                stroke={ovalStroke}
                strokeWidth={ovalState === 'ready' ? 5 : 3.5}
                style={{ transition: 'stroke 200ms ease, stroke-width 200ms ease' }}
              />
            </svg>

            {/* Top Label + Close */}
            <div className="absolute top-3 inset-x-3 flex items-center justify-between">
              <span className="rounded-full bg-black/55 backdrop-blur-sm px-3 py-1 text-[10px] font-black uppercase tracking-widest text-white">
                Live Selfie
              </span>
              <button
                type="button"
                onClick={closeCamera}
                aria-label="Close camera"
                className="rounded-full bg-black/55 hover:bg-black/80 p-1.5 text-white transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Loading Overlay */}
            {initializing && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/70 backdrop-blur-sm gap-3">
                <Loader2 className="animate-spin text-pak-teal" size={32} />
                <p className="text-xs font-bold text-white px-4 text-center">
                  Loading camera &amp; face detector…
                </p>
              </div>
            )}
          </div>

          {/* Short Bilingual Instruction Box */}
          <div
            className={`rounded-2xl border px-4 py-3 text-center transition-colors ${
              ovalState === 'ready'
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : ovalState === 'adjust'
                ? 'border-amber-500/40 bg-amber-500/10'
                : 'border-white/15 bg-white/5'
            }`}
          >
            <p className="text-sm font-bold text-white">{guidance.en}</p>
            <p className="text-xs text-white/75 mt-0.5">{guidance.ur}</p>
          </div>
        </div>
      )}

      {/* Captured Preview with Retake */}
      {capturedUrl && (
        <div className="mx-auto max-w-sm flex flex-col items-center gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5">
          <div className="relative overflow-hidden rounded-2xl border-2 border-emerald-500 shadow-xl w-52 aspect-[3/4] bg-black">
            <img
              src={capturedUrl}
              alt="Live Selfie"
              className="h-full w-full object-cover"
            />
            <div className="absolute top-2.5 right-2.5 rounded-full bg-emerald-500 p-1 text-white shadow">
              <Check size={14} className="stroke-[3]" />
            </div>
          </div>

          <div className="text-center text-xs font-black uppercase tracking-[0.2em] text-emerald-400">
            Live Selfie
          </div>

          <button
            onClick={handleRetake}
            type="button"
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-5 py-2.5 text-xs font-black uppercase tracking-widest text-white transition-colors cursor-pointer"
          >
            <RefreshCw size={14} /> Retake
          </button>
        </div>
      )}

      <canvas ref={captureCanvasRef} style={{ display: 'none' }} />
    </div>
  );
};

export default SelfieCapture;
