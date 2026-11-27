import { useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Github,
  Instagram,
  Linkedin,
  Loader2,
  Mail,
  Send,
} from 'lucide-react';
import { profile } from '@/data/profile';
import { copyToClipboard } from '@/lib/utils';

const WEB3FORMS_ACCESS_KEY = import.meta.env.VITE_WEB3FORMS_KEY?.trim() ?? '';
const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';

export function ContactComposer() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subjectInput, setSubjectInput] = useState('');
  const [message, setMessage] = useState('');
  const [botcheck, setBotcheck] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [statusText, setStatusText] = useState<string | null>(null);

  const buildComposedEmail = () => {
    const senderName = name.trim() || 'Visitor';
    const senderEmail = email.trim();
    const subject = subjectInput.trim() || `Message from ${senderName}`;
    const bodyText = senderEmail
      ? `From: ${senderName} (${senderEmail})\n\n${message.trim()}`
      : `From: ${senderName}\n\n${message.trim()}`;
    return { subject, bodyText };
  };

  const handleCopyEmail = async () => {
    const ok = await copyToClipboard(profile.email);
    setCopiedEmail(ok);
    window.setTimeout(() => setCopiedEmail(false), 2400);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;

    if (!WEB3FORMS_ACCESS_KEY) {
      setStatus('error');
      setStatusText(
        'Direct form delivery is not configured on this environment — please use Open in Gmail or Copy Message.'
      );
      return;
    }

    const senderName = name.trim() || 'Visitor';
    const customSubject = subjectInput.trim() || `Message from ${senderName}`;

    setStatus('sending');
    setStatusText(null);

    try {
      const res = await fetch(WEB3FORMS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          subject: customSubject,
          from_name: `${senderName} : Portfolio Connect`,
          botcheck,
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | { success?: boolean; message?: string }
        | null;

      if (res.ok && data?.success) {
        setStatus('sent');
        setStatusText('Message delivered! Thanks for reaching out.');
        setName('');
        setEmail('');
        setSubjectInput('');
        setMessage('');
      } else {
        setStatus('error');
        setStatusText(
          data?.message || 'Could not send right now — please use Open in Gmail or Copy Message.'
        );
      }
    } catch {
      setStatus('error');
      setStatusText('Network error while sending — please use Open in Gmail or Copy Message.');
    }
  };

  const handleOpenGmail = () => {
    const { subject, bodyText } = buildComposedEmail();
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(profile.email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
    window.open(gmailUrl, '_blank', 'noopener,noreferrer');
    setStatus('idle');
    setStatusText('Opened a pre-filled Gmail compose draft in a new tab.');
    window.setTimeout(() => setStatusText(null), 4500);
  };

  const handleCopyMessage = async () => {
    const { subject, bodyText } = buildComposedEmail();
    const ok = await copyToClipboard(`To: ${profile.email}\nSubject: ${subject}\n\n${bodyText}`);
    setCopiedMessage(ok);
    window.setTimeout(() => setCopiedMessage(false), 2600);
  };

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
      {/* Left: Direct Email & Verified Social Profiles */}
      <div className="min-w-0 space-y-6 lg:col-span-5">
        <div>
          <h3 className="font-display text-3xl font-bold text-fg">Get in touch.</h3>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            Feel free to reach out about cybersecurity, post-quantum cryptography, machine learning
            research, or software development.
          </p>
        </div>

        <div className="rounded-md border border-border bg-card/85 p-4 backdrop-blur-sm">
          <div className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">
            Email
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <a
              href={`mailto:${profile.email}`}
              className="font-mono text-sm font-semibold text-fg hover:text-accent break-all"
            >
              {profile.email}
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 font-mono text-xs text-fg transition-colors hover:border-accent hover:text-accent"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-3.5 w-3.5 text-accent" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Email</span>
                </>
              )}
            </button>
          </div>
          <span aria-live="polite" className="sr-only">
            {copiedEmail ? 'Email address copied.' : ''}
          </span>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <a
            href={profile.social.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-fg transition-colors hover:border-accent hover:text-accent"
          >
            <Github className="h-4 w-4" />
            <span>GitHub</span>
          </a>
          <a
            href={profile.social.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-fg transition-colors hover:border-accent hover:text-accent"
          >
            <Linkedin className="h-4 w-4" />
            <span>LinkedIn</span>
          </a>
          <a
            href={profile.social.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-fg transition-colors hover:border-accent hover:text-accent"
          >
            <Instagram className="h-4 w-4" />
            <span>Instagram</span>
          </a>
        </div>
      </div>

      {/* Right: Clean Solid Contact Card (allows robot peek-a-boo behind edges cleanly) */}
      <form
        id="contact-message-box"
        onSubmit={handleSubmit}
        className="min-w-0 rounded-lg border border-border bg-card p-5 sm:p-6 shadow-xl lg:col-span-7"
      >
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Mail className="h-4 w-4 text-accent" />
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
            Send a Message
          </span>
        </div>

        <div className="mt-5 space-y-4">
          <input
            type="checkbox"
            name="botcheck"
            tabIndex={-1}
            autoComplete="off"
            checked={botcheck}
            onChange={(e) => setBotcheck(e.target.checked)}
            className="hidden"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="connect-name" className="block font-mono text-[11px] uppercase text-fg-muted">
                Name
              </label>
              <input
                id="connect-name"
                type="text"
                required
                disabled={status === 'sending'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="mt-1.5 w-full rounded-sm border border-border bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-muted/65 disabled:opacity-60"
              />
            </div>

            <div>
              <label htmlFor="connect-email" className="block font-mono text-[11px] uppercase text-fg-muted">
                Email
              </label>
              <input
                id="connect-email"
                type="email"
                required
                disabled={status === 'sending'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-sm border border-border bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-muted/65 disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label htmlFor="connect-subject" className="block font-mono text-[11px] uppercase text-fg-muted">
              Subject
            </label>
            <input
              id="connect-subject"
              type="text"
              disabled={status === 'sending'}
              value={subjectInput}
              onChange={(e) => setSubjectInput(e.target.value)}
              placeholder="What is this about?"
              className="mt-1.5 w-full rounded-sm border border-border bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-muted/65 disabled:opacity-60"
            />
          </div>

          <div>
            <label htmlFor="connect-message" className="block font-mono text-[11px] uppercase text-fg-muted">
              Message
            </label>
            <textarea
              id="connect-message"
              rows={3}
              required
              disabled={status === 'sending'}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message here..."
              className="mt-1.5 w-full rounded-sm border border-border bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-muted/65 disabled:opacity-60"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={status === 'sending'}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {status === 'sending' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending…</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Send Message</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenGmail}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2.5 text-xs font-medium text-fg transition-colors hover:border-accent hover:text-accent"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open in Gmail</span>
            </button>

            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2.5 text-xs font-medium text-fg transition-colors hover:border-accent hover:text-accent"
            >
              {copiedMessage ? (
                <>
                  <Check className="h-3.5 w-3.5 text-accent" />
                  <span>Copied Message</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Message</span>
                </>
              )}
            </button>
          </div>

          {statusText && (
            <p
              aria-live="polite"
              className={`text-xs ${status === 'error' ? 'text-rose-400' : 'text-accent'}`}
            >
              {statusText}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
