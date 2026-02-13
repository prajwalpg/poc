import { useEffect, useRef, useState } from 'react';
import { useProctor } from '@/context/ProctorContext';
import { SUSPICIOUS_OBJECTS, HIGH_RISK_OBJECTS } from '@/lib/violations';

const CameraFeed = () => {
  const { addViolation, isTestActive } = useProctor();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modelRef = useRef<any>(null);
  const faceModelRef = useRef<any>(null);
  const handModelRef = useRef<any>(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [modelStatus, setModelStatus] = useState('Loading AI models...');

  // Start camera
  useEffect(() => {
    let stream: MediaStream;
    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (e) {
        console.error('Camera error:', e);
      }
    };
    startCamera();
    return () => { stream?.getTracks().forEach(t => t.stop()); };
  }, []);

  // Load models
  useEffect(() => {
    const load = async () => {
      try {
        setModelStatus('Loading TensorFlow.js...');
        await import('@tensorflow/tfjs');
        setModelStatus('Loading object detection model...');
        const cocoSsd = await import('@tensorflow-models/coco-ssd');
        modelRef.current = await cocoSsd.load();
        setModelStatus('Loading face detection model...');
        const blazeface = await import('@tensorflow-models/blazeface');
        faceModelRef.current = await blazeface.load();
        setModelStatus('Loading hand detection model...');
        const handpose = await import('@tensorflow-models/handpose');
        handModelRef.current = await handpose.load();
        setModelsLoaded(true);
        setModelStatus('AI models ready');
      } catch (e) {
        console.error('Model load error:', e);
        setModelStatus('Models failed to load — browser detection still active');
      }
    };
    load();
  }, []);

  // Detection loop
  useEffect(() => {
    if (!isTestActive || !modelsLoaded) return;

    const interval = setInterval(async () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Object detection — detect ALL objects
      if (modelRef.current) {
        try {
          const predictions = await modelRef.current.detect(video);
          for (const pred of predictions) {
            const isSuspicious = SUSPICIOUS_OBJECTS.includes(pred.class);
            const isHighRisk = HIGH_RISK_OBJECTS.includes(pred.class);
            const isPerson = pred.class === 'person';

            // Flag suspicious objects
            if (isSuspicious && pred.score > 0.5) {
              addViolation(
                `${pred.class.charAt(0).toUpperCase() + pred.class.slice(1)} Detected`,
                isHighRisk ? 'high' : 'medium',
                `${pred.class} detected with ${(pred.score * 100).toFixed(0)}% confidence`
              );
            }

            // Draw bounding box for EVERY detected object
            const [x, y, w, h] = pred.bbox;
            ctx.strokeStyle = isSuspicious ? '#ef4444' : isPerson ? '#22c55e' : '#3b82f6';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, w, h);
            // Label background
            const label = `${pred.class} ${(pred.score * 100).toFixed(0)}%`;
            const textW = ctx.measureText(label).width + 8;
            ctx.fillStyle = isSuspicious ? 'rgba(239,68,68,0.7)' : isPerson ? 'rgba(34,197,94,0.7)' : 'rgba(59,130,246,0.7)';
            ctx.fillRect(x, y - 20, textW, 20);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 12px monospace';
            ctx.fillText(label, x + 4, y - 6);
          }
        } catch (e) { /* ignore detection errors */ }
      }

      // Face detection
      if (faceModelRef.current) {
        try {
          const faces = await faceModelRef.current.estimateFaces(video, false);
          if (faces.length === 0) {
            addViolation('Face Absent', 'critical', 'No face detected in camera frame');
          } else if (faces.length > 1) {
            addViolation('Multiple Faces', 'critical', `${faces.length} faces detected in frame`);
          }
          for (const face of faces) {
            const tl = face.topLeft as number[];
            const br = face.bottomRight as number[];
            const w = br[0] - tl[0];
            const h = br[1] - tl[1];
            ctx.strokeStyle = '#22c55e';
            ctx.lineWidth = 2;
            ctx.strokeRect(tl[0], tl[1], w, h);

            // Simple gaze estimation
            const faceCenter = (tl[0] + br[0]) / 2;
            const videoCenter = video.videoWidth / 2;
            const deviation = Math.abs(faceCenter - videoCenter) / video.videoWidth;
            if (deviation > 0.15) {
              addViolation('Gaze Deviation', 'medium', 'Candidate appears to be looking away from screen');
              ctx.strokeStyle = '#f59e0b';
              ctx.lineWidth = 3;
              ctx.strokeRect(tl[0] - 4, tl[1] - 4, w + 8, h + 8);
            }
          }
        } catch (e) { /* ignore */ }
      }
    }, 200);

    return () => clearInterval(interval);
  }, [isTestActive, modelsLoaded, addViolation]);

  return (
    <div className="relative aspect-video rounded-lg overflow-hidden bg-secondary border border-border/50">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-full h-full object-cover"
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
      {/* Live indicator */}
      <div className="absolute top-3 left-3 flex items-center gap-2 bg-background/80 backdrop-blur px-3 py-1.5 rounded-full text-xs">
        <div className="w-2 h-2 rounded-full bg-destructive animate-pulse-live" />
        <span className="text-foreground font-medium">LIVE</span>
      </div>
      {/* Model status */}
      <div className="absolute bottom-3 left-3 right-3">
        <div className="bg-background/80 backdrop-blur px-3 py-1.5 rounded text-xs text-muted-foreground">
          {modelsLoaded ? (
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-success" />
              AI Detection Active
            </span>
          ) : (
            <span>{modelStatus}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default CameraFeed;
