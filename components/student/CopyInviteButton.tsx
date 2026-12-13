'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { inviteUrl } from '@/lib/invite-shared';

interface CopyInviteButtonProps {
  inviteToken: string;
  fullWidth?: boolean;
}

type CopyState = 'idle' | 'copied' | 'manual';

/** Copy text using the Clipboard API, falling back to a hidden textarea + execCommand. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function CopyInviteButton({ inviteToken, fullWidth = true }: CopyInviteButtonProps) {
  const [state, setState] = useState<CopyState>('idle');
  const [link, setLink] = useState('');
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Build the link from the page's own origin, so it works on localhost, previews and production.
  useEffect(() => {
    setLink(inviteUrl(window.location.origin, inviteToken));
  }, [inviteToken]);

  useEffect(() => () => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
  }, []);

  const handleCopy = async () => {
    const url = link || inviteUrl(window.location.origin, inviteToken);
    const ok = await copyText(url);
    if (ok) {
      setState('copied');
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setState('idle'), 2000);
    } else {
      // Last resort: show the link selected so the student can copy it by hand.
      setState('manual');
      setTimeout(() => inputRef.current?.select(), 0);
    }
  };

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant={state === 'copied' ? 'primary' : 'outline'}
        size="lg"
        fullWidth={fullWidth}
        onClick={handleCopy}
        aria-live="polite"
      >
        {state === 'copied' ? '✓ Copied' : '🔗 Copy invite link'}
      </Button>
      {state === 'manual' && (
        <div>
          <label htmlFor="invite-link" className="block text-sm text-gray-600 mb-1">
            Copying isn&apos;t allowed here. Select the link and copy it:
          </label>
          <input
            id="invite-link"
            ref={inputRef}
            readOnly
            value={link}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
        </div>
      )}
      <p className="text-xs text-gray-500">
        Anyone with this link can see this drop and join it. It doesn&apos;t include your name or details.
      </p>
    </div>
  );
}
