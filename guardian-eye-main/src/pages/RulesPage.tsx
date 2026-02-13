import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle2, ChevronRight, Camera, UserCheck, Hand, ShieldAlert, AlertTriangle } from 'lucide-react';
import { useProctor } from '@/context/ProctorContext';
import * as handpose from '@tensorflow-models/handpose';
import * as blazeface from '@tensorflow-models/blazeface';
import '@tensorflow/tfjs';

const STEPS = [
    { id: 'system', label: 'System Check', icon: Camera },
    { id: 'calibration', label: 'Calibration', icon: UserCheck },
    { id: 'rules', label: 'Instructions', icon: ShieldAlert },
];

const RulesPage = () => {
    const [currentStep, setCurrentStep] = useState(0);
    const [cameraOk, setCameraOk] = useState(false);
    const [micOk, setMicOk] = useState(false);
    const [faceDetected, setFaceDetected] = useState(false);
    const [handGesture, setHandGesture] = useState<number | null>(null);
    const [gesturesVerified, setGesturesVerified] = useState([false, false, false]); // 1, 2, 3
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [calibrating, setCalibrating] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const navigate = useNavigate();
    const { setUsername } = useProctor();

    // Load models
    useEffect(() => {
        const loadModels = async () => {
            await Promise.all([
                handpose.load(),
                blazeface.load()
            ]).then(() => setModelsLoaded(true));
        };
        loadModels();
    }, []);

    const streamRef = useRef<MediaStream | null>(null);

    // Camera handling
    useEffect(() => {
        const startCamera = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
                setCameraOk(stream.getVideoTracks().length > 0);
                setMicOk(stream.getAudioTracks().length > 0);
            } catch (e) {
                console.error(e);
            }
        };
        startCamera();
        return () => { streamRef.current?.getTracks().forEach(t => t.stop()); };
    }, []);

    // Re-attach stream when step changes
    useEffect(() => {
        if (videoRef.current && streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
        }
    }, [currentStep]);

    // Detection Loop
    useEffect(() => {
        if (!modelsLoaded || currentStep !== 1) return;

        let animationId: number;
        let handModel: handpose.HandPose;
        let faceModel: any;

        const runDetection = async () => {
            handModel = await handpose.load();
            faceModel = await blazeface.load();

            const detect = async () => {
                if (!videoRef.current || videoRef.current.readyState < 2) {
                    animationId = requestAnimationFrame(detect);
                    return;
                }

                const video = videoRef.current;

                // Face Detection
                const faces = await faceModel.estimateFaces(video, false);
                setFaceDetected(faces.length === 1);

                // Hand Detection
                const hands = await handModel.estimateHands(video);
                if (hands.length > 0) {
                    const landmarks = hands[0].landmarks;
                    const fingers = countFingers(landmarks);
                    setHandGesture(fingers);

                    if (fingers >= 1 && fingers <= 3) {
                        setGesturesVerified(prev => {
                            const newVer = [...prev];
                            newVer[fingers - 1] = true;
                            return newVer;
                        });
                    }
                } else {
                    setHandGesture(null);
                }

                animationId = requestAnimationFrame(detect);
            };
            detect();
        };

        runDetection();
        return () => cancelAnimationFrame(animationId);
    }, [modelsLoaded, currentStep]);

    const countFingers = (landmarks: number[][]) => {
        // Thumb
        const thumbIsUp = landmarks[4][0] < landmarks[3][0] && landmarks[4][1] < landmarks[3][1]; // Approximate for right hand
        // Fingers
        const tips = [8, 12, 16, 20];
        const bases = [5, 9, 13, 17];
        let count = 0;
        tips.forEach((tip, i) => {
            if (landmarks[tip][1] < landmarks[bases[i]][1]) count++;
        });
        // Thumb logic is tricky without handedness, simplifying:
        // Just count extended fingers based on y-position for 4 fingers, thumb x-pos
        // Better simple logic:
        // 8 (Index), 12 (Middle), 16 (Ring), 20 (Pinky)
        let fingersUp = 0;
        if (landmarks[8][1] < landmarks[6][1]) fingersUp++;
        if (landmarks[12][1] < landmarks[10][1]) fingersUp++;
        if (landmarks[16][1] < landmarks[14][1]) fingersUp++;
        if (landmarks[20][1] < landmarks[18][1]) fingersUp++;
        // Thumb
        // if (Math.abs(landmarks[4][0] - landmarks[0][0]) > Math.abs(landmarks[3][0] - landmarks[0][0])) fingersUp++;

        return fingersUp;
    };

    const nextStep = () => setCurrentStep(p => p + 1);

    return (
        <div className="min-h-screen bg-background p-6 flex flex-col items-center">
            <div className="w-full max-w-4xl space-y-8">

                {/* Stepper */}
                <div className="flex justify-between relative">
                    <div className="absolute top-1/2 left-0 w-full h-1 bg-secondary -z-10 -translate-y-1/2" />
                    {STEPS.map((step, idx) => (
                        <div key={step.id} className={`flex flex-col items-center gap-2 bg-background px-4 ${idx <= currentStep ? 'text-primary' : 'text-muted-foreground'}`}>
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${idx <= currentStep ? 'border-primary bg-primary/10' : 'border-muted bg-secondary'}`}>
                                {idx < currentStep ? <CheckCircle2 className="w-6 h-6" /> : <step.icon className="w-5 h-5" />}
                            </div>
                            <span className="text-sm font-medium">{step.label}</span>
                        </div>
                    ))}
                </div>

                <div className="bg-card border border-border/50 rounded-xl p-8 min-h-[400px]">
                    {currentStep === 0 && (
                        <div className="space-y-6 text-center">
                            <h2 className="text-2xl font-bold">System Compatibility Check</h2>
                            <div className="grid md:grid-cols-2 gap-8">
                                <div className="aspect-video bg-black rounded-lg overflow-hidden relative">
                                    <video ref={videoRef} autoPlay muted className="w-full h-full object-cover" />
                                    {!cameraOk && <div className="absolute inset-0 flex items-center justify-center text-white/50">Camera Off</div>}
                                </div>
                                <div className="flex flex-col justify-center space-y-4 text-left">
                                    <CheckItem label="Camera Access" checked={cameraOk} />
                                    <CheckItem label="Microphone Access" checked={micOk} />
                                    <CheckItem label="Internet Connection" checked={navigator.onLine} />
                                    <Button
                                        className="mt-4 w-full"
                                        disabled={!cameraOk || !micOk}
                                        onClick={nextStep}
                                    >
                                        Continue to Calibration
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {currentStep === 1 && (
                        <div className="space-y-6 text-center">
                            <h2 className="text-2xl font-bold">Face & Hand Calibration</h2>
                            <p className="text-muted-foreground">Please center your face and show specific hand gestures to verify responsiness.</p>

                            <div className="grid md:grid-cols-2 gap-8">
                                <div className="aspect-video bg-black rounded-lg overflow-hidden relative">
                                    <video ref={videoRef} autoPlay muted className="w-full h-full object-cover" />

                                    {/* Overlay */}
                                    <div className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
                                        {faceDetected ? "Face Detected ✅" : "No Face ❌"}
                                    </div>
                                    {handGesture !== null && (
                                        <div className="absolute bottom-4 left-4 bg-primary text-black px-3 py-1 rounded-full text-lg font-bold">
                                            ✋ {handGesture}
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-col justify-center space-y-6 text-left">
                                    <div className="space-y-2">
                                        <h3 className="font-semibold">Required Actions:</h3>
                                        <CheckItem label="Face Centered & Detected" checked={faceDetected} />
                                        <div className="flex gap-2 items-center">
                                            <span>Show Fingers:</span>
                                            <Badge active={gesturesVerified[0]}>1</Badge>
                                            <Badge active={gesturesVerified[1]}>2</Badge>
                                            <Badge active={gesturesVerified[2]}>3</Badge>
                                        </div>
                                    </div>

                                    <Button
                                        className="mt-4 w-full"
                                        disabled={!faceDetected || !gesturesVerified.every(v => v)}
                                        onClick={nextStep}
                                    >
                                        Capture & Continue
                                    </Button>
                                    {!modelsLoaded && <p className="text-xs text-muted-foreground animate-pulse">Loading AI Models...</p>}
                                </div>
                            </div>
                        </div>
                    )}

                    {currentStep === 2 && (
                        <div className="space-y-6">
                            <h2 className="text-2xl font-bold text-center">Exam Rules & Instructions</h2>
                            <div className="grid md:grid-cols-2 gap-6 text-left">
                                <div className="space-y-4">
                                    <RuleItem icon={UserCheck} text="Stay in camera view at all times." />
                                    <RuleItem icon={ShieldAlert} text="No mobile phones or prohibited devices." />
                                    <RuleItem icon={AlertTriangle} text="Looking away frequently will trigger warnings." />
                                </div>
                                <div className="space-y-4">
                                    <RuleItem icon={Hand} text="Hand gestures will be monitored." />
                                    <div className="bg-secondary/50 p-4 rounded-lg text-sm text-muted-foreground">
                                        By clicking "Start Assessment", you agree to be monitored by our AI proctoring system.
                                        Violations will be recorded and reported.
                                    </div>
                                </div>
                            </div>
                            <div className="flex justify-center pt-6">
                                <Button size="lg" className="w-full md:w-1/3" onClick={() => navigate('/test')}>
                                    Start Assessment <ChevronRight className="ml-2 w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const CheckItem = ({ label, checked }: { label: string; checked: boolean }) => (
    <div className={`flex items-center gap-3 p-3 rounded-lg border ${checked ? 'bg-success/10 border-success/30' : 'bg-secondary border-border'}`}>
        {checked ? <CheckCircle2 className="w-5 h-5 text-success" /> : <div className="w-5 h-5 rounded-full border-2 border-muted" />}
        <span className={checked ? 'text-foreground' : 'text-muted-foreground'}>{label}</span>
    </div>
);

const Badge = ({ children, active }: { children: React.ReactNode, active: boolean }) => (
    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold border ${active ? 'bg-success text-success-foreground border-success' : 'bg-secondary text-muted-foreground border-border'}`}>
        {children}
    </div>
);

const RuleItem = ({ icon: Icon, text }: { icon: any, text: string }) => (
    <div className="flex items-start gap-4 p-4 rounded-lg bg-secondary/30">
        <Icon className="w-6 h-6 text-primary shrink-0" />
        <span className="text-sm">{text}</span>
    </div>
);

export default RulesPage;
