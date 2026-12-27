import { Award, Camera, Code2, Cpu, Mic, Music, Rocket, Terminal } from 'lucide-react';
import type { PosterIcon } from '../lib/types';

export function EventPosterIcon({ icon, className = 'h-7 w-7' }: { icon: PosterIcon; className?: string }) {
  switch (icon) {
    case 'code':
      return <Code2 className={className} aria-hidden="true" />;
    case 'rocket':
      return <Rocket className={className} aria-hidden="true" />;
    case 'camera':
      return <Camera className={className} aria-hidden="true" />;
    case 'music':
      return <Music className={className} aria-hidden="true" />;
    case 'mic':
      return <Mic className={className} aria-hidden="true" />;
    case 'terminal':
      return <Terminal className={className} aria-hidden="true" />;
    case 'cpu':
      return <Cpu className={className} aria-hidden="true" />;
    case 'award':
      return <Award className={className} aria-hidden="true" />;
  }
}
