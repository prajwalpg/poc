import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Mic, CheckCircle2, XCircle, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const PermissionCheck = () => {
  const [cameraOk, setCameraOk] = useState<boolean | null>(null);
  const [micOk, setMicOk] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const navigate = useNavigate();

  const checkPermissions = async () => {
    setChecking(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraOk(stream.getVideoTracks().length > 0);
      setMicOk(stream.getAudioTracks().length > 0);
    } catch {
      setCameraOk(false);
      setMicOk(false);
    }
    setChecking(false);
  };

  useEffect(() => {
    checkPermissions();
    return () => {
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, []);

  const allGood = cameraOk && micOk;

  const handleStart = () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    navigate('/test');
  };

  return (
    <div className="min-h-screen flex items-center justify-center grid-bg p-4">
      <div className="w-full max-w-2xl animate-fade-in-up">
        <div className="flex items-center gap-3 mb-8">
          <Shield className="w-6 h-6 text-primary" />
          <h1 className="text-xl font-bold">System Verification</h1>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="bg-card/80 border-border/50">
            <CardContent className="p-6">
              <div className="aspect-video rounded-lg overflow-hidden bg-secondary mb-4 scan-line">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-sm text-muted-foreground text-center">Camera Preview</p>
            </CardContent>
          </Card>

          <div className="space-y-4 flex flex-col justify-center">
            <PermItem label="Camera Access" status={cameraOk} icon={Camera} />
            <PermItem label="Microphone Access" status={micOk} icon={Mic} />

            <div className="pt-4">
              {allGood ? (
                <Button onClick={handleStart} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
                  Start Assessment
                </Button>
              ) : (
                <Button onClick={checkPermissions} disabled={checking} variant="outline" className="w-full">
                  {checking ? 'Checking...' : 'Retry Permissions'}
                </Button>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              Camera and microphone are required for proctoring. All data is processed locally.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const PermItem = ({ label, status, icon: Icon }: { label: string; status: boolean | null; icon: React.ElementType }) => (
  <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 border border-border/50">
    <Icon className="w-5 h-5 text-muted-foreground" />
    <span className="flex-1 text-sm">{label}</span>
    {status === null ? (
      <div className="w-5 h-5 rounded-full border-2 border-muted-foreground animate-spin border-t-transparent" />
    ) : status ? (
      <CheckCircle2 className="w-5 h-5 text-success" />
    ) : (
      <XCircle className="w-5 h-5 text-destructive" />
    )}
  </div>
);

export default PermissionCheck;
