'use client';
import { useEffect, useState } from 'react';
import { collaboration } from './api';

// While FITOS_PROFESSIONAL_ENABLED is off every collaboration route answers the same safe 404
// (PRO-R01), so the web shows the module only when the audit route answers with its page shape.
export function useCollaborationEnabled(): boolean | null {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    collaboration.audit().then(() => live && setEnabled(true), () => live && setEnabled(false));
    return () => { live = false; };
  }, []);
  return enabled;
}
