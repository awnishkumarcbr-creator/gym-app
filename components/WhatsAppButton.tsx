'use client';

import { MessageCircle } from 'lucide-react';
import type { MessageKind } from '@/lib/types';

/**
 * Green WhatsApp click-to-chat anchor button (never window.open).
 * Fires a lightweight non-blocking POST to log `manual_opened` in message_log.
 */
export function WhatsAppButton({
  href,
  personId,
  membershipId,
  kind,
  label,
  onOpened,
  compact = false,
  className = '',
}: {
  href: string;
  personId: string;
  membershipId: number | null;
  kind: MessageKind;
  label?: string;
  onOpened?: () => void;
  compact?: boolean;
  className?: string;
}) {
  function handleClick() {
    try {
      void fetch('/api/admin/whatsapp/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          person_id: personId,
          membership_id: membershipId,
          kind,
        }),
        keepalive: true,
      });
    } catch {
      // Never block opening WhatsApp if logging fails transiently.
    }
    onOpened?.();
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      title={label || 'WhatsApp'}
      aria-label={label || 'WhatsApp'}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#16a34a] font-semibold text-white shadow-xs transition hover:bg-[#15803d] ${
        compact ? 'min-h-[36px] min-w-[36px] px-2.5 py-1.5 text-xs' : 'min-h-[40px] px-3.5 py-2 text-xs'
      } ${className}`}
    >
      <MessageCircle className="h-4 w-4 shrink-0" />
      {label && <span>{label}</span>}
    </a>
  );
}
