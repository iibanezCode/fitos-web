export const SCAN_FORMATS = ['ean_13', 'ean_8', 'upc_a'];
export type ScanSupport = { ok: true } | { ok: false; reason: string };
export const scanReasons = {
  desktop: 'El escaneo con cámara solo está disponible en móviles y tablets. Escribe el código.',
  insecure: 'La cámara solo está disponible en una página segura (HTTPS). Escribe el código.',
  browser: 'Este navegador no puede leer códigos con la cámara. Escribe el código.',
  camera: 'Este dispositivo no tiene cámara. Escribe el código.',
  denied: 'No tenemos permiso para usar la cámara. Escribe el código.',
  missing: 'No encontramos ninguna cámara. Escribe el código.',
  failed: 'No se ha podido abrir la cámara. Escribe el código.',
  unreadable: 'No se puede leer el código. Prueba con más luz o escríbelo.',
};
export type BarcodeDetectorLike = { detect(source: unknown): Promise<{ rawValue?: string }[]> };
type DetectorClass = { new (options?: { formats: string[] }): BarcodeDetectorLike; getSupportedFormats?: () => Promise<string[]> };
export const detectorClass = (): DetectorClass | undefined => (globalThis as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
/** GS1 check digit for EAN-8, UPC-A and EAN-13; only digits of those lengths can be valid. */
export function validGtin(code: string): boolean {
  if (!/^\d+$/.test(code) || ![8, 12, 13].includes(code.length)) return false;
  const digits = code.split('').map(Number), check = digits.pop() as number;
  const sum = digits.reverse().reduce((total, digit, index) => total + digit * (index % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}
export async function scanSupport(): Promise<ScanSupport> {
  try {
    const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    if (!coarse) return { ok: false, reason: scanReasons.desktop };
    if (window.isSecureContext !== true) return { ok: false, reason: scanReasons.insecure };
    const Detector = detectorClass();
    if (!Detector) return { ok: false, reason: scanReasons.browser };
    if (typeof Detector.getSupportedFormats === 'function') {
      const formats = await Detector.getSupportedFormats();
      if (!SCAN_FORMATS.every(format => formats.includes(format))) return { ok: false, reason: scanReasons.browser };
    }
    const media = navigator.mediaDevices;
    if (!media || typeof media.getUserMedia !== 'function') return { ok: false, reason: scanReasons.camera };
    if (typeof media.enumerateDevices === 'function') {
      const devices = await media.enumerateDevices();
      if (devices.length > 0 && !devices.some(device => device.kind === 'videoinput')) return { ok: false, reason: scanReasons.camera };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: scanReasons.browser };
  }
}
