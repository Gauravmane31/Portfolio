import { Github, Linkedin, BarChart3, Link as LinkIcon } from 'lucide-react';
import type { SocialKey } from '@/data/portfolio';

const map = { github: Github, linkedin: Linkedin, codolio: BarChart3 } as const;
export default function SocialIcon({ k, size = 18 }: { k: SocialKey; size?: number }) {
  const Icon = map[k] ?? LinkIcon;
  return <Icon size={size} aria-hidden />;
}
