'use client';

import React from 'react';
import { useSubscription } from '@/hooks/useSubscription';

/** Mention de l'essai gratuit, masquée si le compte l'a déjà utilisé */
export default function MentionEssai({ className, children }: { className?: string; children: React.ReactNode }) {
  const { canStartTrial } = useSubscription();
  return canStartTrial ? <p className={className}>{children}</p> : null;
}
