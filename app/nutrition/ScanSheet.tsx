'use client';
import { useEffect, useRef, useState } from 'react';
import { Button, Field, Sheet } from '../ui';
import { cleanCode, validCode } from './off';
import { detectorClass, scanReasons, SCAN_FORMATS, validGtin } from './scan';

export const SCAN_NOTICE_MS = 20000, SCAN_INTERVAL_MS = 250;
export type ScanError = 'denied' | 'missing' | 'failed';
export function ScanSheet({ onCode, onTyped, onError, onClose }: { onCode: (code: string) => void; onTyped: (code: string) => void; onError: (kind: ScanError) => void; onClose: () => void }) {
  const [unreadable, setUnreadable] = useState(false), [typed, setTyped] = useState(''), [problem, setProblem] = useState('');
  const video = useRef<HTMLVideoElement>(null);
  const callbacks = useRef({ onCode, onError, onClose });
  callbacks.current = { onCode, onError, onClose };
  useEffect(() => {
    let alive = true, stream: MediaStream | null = null, loop: ReturnType<typeof setTimeout> | undefined, notice: ReturnType<typeof setTimeout> | undefined;
    function stop() {
      alive = false;
      clearTimeout(loop); clearTimeout(notice);
      stream?.getTracks().forEach(track => track.stop());
      stream = null;
      if (video.current) video.current.srcObject = null;
    }
    async function start() {
      let opened: MediaStream;
      try {
        opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      } catch (cause) {
        if (!alive) return;
        const name = cause instanceof Error || (typeof cause === 'object' && cause !== null) ? String((cause as { name?: unknown }).name) : '';
        stop();
        callbacks.current.onError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'missing' : 'failed');
        return;
      }
      if (!alive) { opened.getTracks().forEach(track => track.stop()); return; }
      stream = opened;
      const Detector = detectorClass();
      if (!Detector) { stop(); callbacks.current.onError('failed'); return; }
      const detector = new Detector({ formats: SCAN_FORMATS });
      if (video.current) {
        video.current.srcObject = opened;
        try { void Promise.resolve(video.current.play()).catch(() => undefined); } catch { /* the preview is optional */ }
      }
      notice = setTimeout(() => { if (alive) setUnreadable(true); }, SCAN_NOTICE_MS);
      const tick = async () => {
        if (!alive) return;
        try {
          const found = await detector.detect(video.current);
          if (!alive) return;
          const hit = found.map(item => item.rawValue ?? '').find(validGtin);
          if (hit) { stop(); callbacks.current.onCode(hit); return; }
        } catch { /* a frame that cannot be read is skipped */ }
        if (alive) loop = setTimeout(tick, SCAN_INTERVAL_MS);
      };
      loop = setTimeout(tick, SCAN_INTERVAL_MS);
    }
    void start();
    return stop;
  }, []);
  function submit(event: React.FormEvent) {
    event.preventDefault();
    const clean = cleanCode(typed);
    if (!validCode(clean)) { setProblem('Escribe 8, 12, 13 o 14 dígitos'); return; }
    onTyped(clean);
  }
  return <Sheet title="Escanear código de barras" onClose={onClose} actions={<Button data-autofocus onClick={onClose}>Cerrar</Button>}>
    <video ref={video} className="nutrition-scan-video" playsInline muted aria-label="Vista previa de la cámara" />
    <p className="nutrition-muted">Apunta la cámara al código de barras</p>
    {unreadable && <p role="status" className="nutrition-off-error">{scanReasons.unreadable}</p>}
    <form onSubmit={submit} className="nutrition-off-form"><Field label="Escribir código" inputMode="numeric" value={typed} onChange={event => setTyped(event.target.value)} placeholder="8410000001013" error={problem || undefined} /><Button type="submit">Buscar código</Button></form>
  </Sheet>;
}
