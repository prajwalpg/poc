import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProctor } from '@/context/ProctorContext';
import { Shield, Eye, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

const Login = () => {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { setUsername } = useProctor();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }
    setUsername(name.trim());
    navigate('/rules');
  };

  return (
    <div className="min-h-screen flex items-center justify-center grid-bg p-4">
      <div className="w-full max-w-md animate-fade-in-up">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 glow-primary">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">ProctorGuard</h1>
          <p className="text-muted-foreground text-sm mt-1">AI-Powered Assessment Security</p>
        </div>

        <Card className="border-border/50 bg-card/80 backdrop-blur">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-lg">Sign In to Begin</CardTitle>
            <CardDescription>Enter your credentials to access the assessment</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <Eye className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Candidate Name"
                  value={name}
                  onChange={e => { setName(e.target.value); setError(''); }}
                  className="pl-10 bg-secondary border-border"
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  type="password"
                  placeholder="Access Code"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError(''); }}
                  className="pl-10 bg-secondary border-border"
                />
              </div>
              {error && <p className="text-destructive text-sm">{error}</p>}
              <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
                Proceed to Verification
              </Button>
            </form>
            <div className="mt-6 pt-4 border-t border-border/50">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="w-2 h-2 rounded-full bg-success animate-pulse-live" />
                <span>All processing runs locally — no data leaves your browser</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Login;
