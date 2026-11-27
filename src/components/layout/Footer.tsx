import { Github, Instagram, Linkedin, Mail } from 'lucide-react';
import { profile } from '@/data/profile';

export function Footer() {
  const year = new Date().getFullYear();

  const links = [
    { label: 'GitHub', href: profile.social.github, icon: Github },
    { label: 'LinkedIn', href: profile.social.linkedin, icon: Linkedin },
    { label: 'Instagram', href: profile.social.instagram, icon: Instagram },
    { label: 'Email', href: `mailto:${profile.email}`, icon: Mail },
  ];

  return (
    <footer className="relative z-10 border-t border-border bg-surface/60 py-10 pb-20 sm:pb-12">
      <div className="monograph-container flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between lg:pr-24">
        <div>
          <p className="font-display text-sm font-semibold text-fg">{profile.name}</p>
          <p className="mt-0.5 font-mono text-xs text-fg-muted">
            © {year} {profile.name} · {profile.roleTitle}
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-3">
          {links.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target={item.href.startsWith('mailto:') ? undefined : '_blank'}
              rel={item.href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-fg-muted transition-colors hover:border-accent hover:text-fg"
            >
              <item.icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
