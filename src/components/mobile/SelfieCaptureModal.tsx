import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, RefreshCw, Upload, X } from 'lucide-react';
import {
  captureCompressedSelfieFromVideo,
  compressImageFileToSelfie,
  createVerifiedSnapshotPlaceholder,
} from '../../utils/selfie';
import { formatDisplayDate, formatTimeHHMM } from '../../utils/formatters';

interface SelfieCaptureModalProps {
  mode: 'clock-in' | 'clock-out';
  employeeName: string;
  onConfirm: (photoDataUrl: string) => Promise<void>;
  onClose: () => void;
}

export const SelfieCaptureModal: React.FC<SelfieCaptureModalProps> = ({
  mode,
  employeeName,
  onConfirm,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState('');
  const [cameraReady, setCameraReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async () => {
    setCameraError('');
    setCameraReady(false);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Kamera langsung tidak didukung di browser ini. Gunakan unggah foto atau verifikasi cepat.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
      }
    } catch {
      setCameraError(
        'Akses kamera tidak tersedia atau ditolak. Anda dapat mengunggah foto selfie atau menggunakan verifikasi perangkat.'
      );
    }
  };

  useEffect(() => {
    void startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  const handleSnap = () => {
    if (!videoRef.current || !cameraReady) return;
    const dataUrl = captureCompressedSelfieFromVideo(videoRef.current);
    setCapturedPhoto(dataUrl);
    stopCamera();
  };

  const handleRetake = () => {
    setCapturedPhoto(null);
    void startCamera();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageFileToSelfie(file);
    setCapturedPhoto(compressed);
    stopCamera();
  };

  const handleDeviceSnapshot = () => {
    const stamp = `${mode === 'clock-in' ? 'IN' : 'OUT'} · ${formatDisplayDate(new Date())} ${formatTimeHHMM()}`;
    const snap = createVerifiedSnapshotPlaceholder(
      employeeName,
      stamp,
      mode === 'clock-in' ? '#4F46E5' : '#0F766E'
    );
    setCapturedPhoto(snap);
    stopCamera();
  };

  const handleSubmit = async () => {
    if (!capturedPhoto) return;
    setSubmitting(true);
    try {
      await onConfirm(capturedPhoto);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const title = mode === 'clock-in' ? 'Selfie Clock-In Masuk' : 'Selfie Clock-Out Pulang';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/65 backdrop-blur-xs sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3" />

        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500 font-mono">
              {formatDisplayDate(new Date())} · {formatTimeHHMM()}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Tutup kamera"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Camera / Captured Preview */}
          <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 flex items-center justify-center">
            {capturedPhoto ? (
              <img
                src={capturedPhoto}
                alt="Hasil selfie presensi"
                className="w-full h-full object-cover"
              />
            ) : (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-full object-cover -scale-x-100"
                />
                {!cameraReady && !cameraError && (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-300">
                    Mengaktifkan kamera depan...
                  </div>
                )}
                {cameraError && (
                  <div className="absolute inset-0 bg-slate-900/90 p-5 flex flex-col items-center justify-center text-center gap-3">
                    <Camera className="w-8 h-8 text-slate-400" />
                    <p className="text-xs text-slate-300 leading-relaxed">{cameraError}</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Unggah Foto</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDeviceSnapshot}
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Verifikasi Perangkat</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="user"
            onChange={handleFileUpload}
            className="hidden"
          />

          {/* Bottom Controls */}
          {!capturedPhoto ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={!cameraReady}
                onClick={handleSnap}
                className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Ambil Foto Selfie</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[48px] px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Galeri
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={handleRetake}
                className="min-h-[48px] px-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Ulangi</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Menyimpan...'
                    : mode === 'clock-in'
                    ? 'Kirim Clock-In'
                    : 'Kirim Clock-Out'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
