import { useEffect, useRef } from 'react';
import { useT } from '../../i18n/translate';

/** True when this browser can show a live camera (needs a secure page and a camera). */
export function liveCameraSupported(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
}

interface Props {
  /** The person took a picture. */
  onCapture: (file: File) => void;
  /** The camera could not be opened (no permission, no camera). The caller shows the fallback. */
  onUnavailable: () => void;
  /** Content drawn over the picture: the top bar and the bottom controls. */
  children: React.ReactNode;
  /** Receives a function that takes the picture; lets the bottom controls hold the shutter. */
  shutterRef: React.RefObject<(() => void) | null>;
}

/**
 * The live camera of the scan screen. The picture never leaves the phone: a still is cut from the
 * video, handed on as a file, and the camera is switched off when this component goes away.
 */
export function LiveCamera({ onCapture, onUnavailable, children, shutterRef }: Props) {
  const { t } = useT();
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices
      // Without a size the browser opens a small preview stream (often 640 px), too blurry to read
      // receipt print from. Ask for the sharpest the camera gives; it falls back on its own.
      .getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 3840 },
          height: { ideal: 2160 },
        },
        audio: false,
      })
      .then((opened) => {
        if (cancelled) {
          opened.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = opened;
        if (video.current) video.current.srcObject = opened;
      })
      .catch(() => {
        if (!cancelled) onUnavailable();
      });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [onUnavailable]);

  useEffect(() => {
    shutterRef.current = () => {
      const element = video.current;
      if (!element || !element.videoWidth) return;
      const canvas = document.createElement('canvas');
      canvas.width = element.videoWidth;
      canvas.height = element.videoHeight;
      canvas.getContext('2d')?.drawImage(element, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (blob) onCapture(new File([blob], 'bill.jpg', { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.92,
      );
    };
    const ref = shutterRef;
    return () => {
      ref.current = null;
    };
  }, [onCapture, shutterRef]);

  return (
    <div className="fixed inset-0 z-40 bg-black text-white" data-testid="live-camera">
      <video
        ref={video}
        autoPlay
        playsInline
        muted
        aria-label={t('scan.frameHint')}
        className="absolute inset-0 size-full object-cover"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-11 top-28 bottom-56 sm:inset-x-[20%]"
      >
        <span className="absolute top-0 left-0 size-9 rounded-tl-xl border-t-4 border-l-4 border-emerald-500" />
        <span className="absolute top-0 right-0 size-9 rounded-tr-xl border-t-4 border-r-4 border-emerald-500" />
        <span className="absolute bottom-0 left-0 size-9 rounded-bl-xl border-b-4 border-l-4 border-emerald-500" />
        <span className="absolute right-0 bottom-0 size-9 rounded-br-xl border-r-4 border-b-4 border-emerald-500" />
      </div>
      {children}
    </div>
  );
}
