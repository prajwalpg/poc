export type ViolationSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface Violation {
  id: string;
  type: string;
  severity: ViolationSeverity;
  message: string;
  timestamp: Date;
  points: number;
}

export const SEVERITY_POINTS: Record<ViolationSeverity, number> = {
  low: 2,
  medium: 5,
  high: 10,
  critical: 20,
};

export const SEVERITY_COLORS: Record<ViolationSeverity, string> = {
  low: 'text-muted-foreground',
  medium: 'text-warning',
  high: 'text-destructive',
  critical: 'text-destructive font-bold',
};

export const SUSPICIOUS_OBJECTS = [
  'cell phone', 'book', 'laptop', 'remote', 'mouse',
  'keyboard', 'tablet', 'scissors', 'pen', 'pencil',
  'bottle', 'cup', 'handbag', 'backpack', 'umbrella',
  'tie', 'suitcase', 'clock', 'vase', 'tvmonitor',
  'monitor', 'tv', 'earbuds', 'headphones', 'watch',
];

// Objects that are always suspicious (high severity)
export const HIGH_RISK_OBJECTS = ['cell phone', 'book', 'laptop', 'tablet', 'remote', 'tv', 'tvmonitor', 'monitor'];

// All COCO-SSD classes we want to detect and draw (everything)
export const DETECT_ALL_OBJECTS = true;
