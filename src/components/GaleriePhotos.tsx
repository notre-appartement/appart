'use client';

import { useRef, useState } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

const GLISSEMENT_MIN = 40; // pixels

export function GaleriePhotos({ photos, titre }: { photos: string[]; titre: string }) {
  const [index, setIndex] = useState(0);
  const departTactile = useRef<{ x: number; y: number } | null>(null);
  const plusieurs = photos.length > 1;

  const avancer = (pas: number) => setIndex(i => (i + pas + photos.length) % photos.length);

  return (
    <div
      role="group"
      aria-label="Photos de l'appartement"
      className="bg-white dark:bg-gray-800 rounded-lg shadow-xl overflow-hidden mb-6"
      onKeyDown={(e) => {
        if (!plusieurs) return;
        if (e.key === 'ArrowLeft') avancer(-1);
        if (e.key === 'ArrowRight') avancer(1);
      }}
    >
      <div
        className="relative h-96 bg-gray-100 dark:bg-gray-900"
        onTouchStart={(e) => {
          // À deux doigts, c'est un zoom
          departTactile.current = e.touches.length === 1
            ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
            : null;
        }}
        onTouchEnd={(e) => {
          const depart = departTactile.current;
          departTactile.current = null;
          if (!depart || !plusieurs) return;
          const dx = e.changedTouches[0].clientX - depart.x;
          const dy = e.changedTouches[0].clientY - depart.y;
          if (Math.abs(dx) > GLISSEMENT_MIN && Math.abs(dx) > Math.abs(dy)) avancer(dx < 0 ? 1 : -1);
        }}
      >
        {/* object-contain : montrer la photo entière, même en portrait */}
        <img
          src={photos[index]}
          alt={plusieurs ? `${titre}, photo ${index + 1} sur ${photos.length}` : titre}
          className="w-full h-full object-contain"
        />
        {plusieurs && (
          <>
            <button
              type="button"
              onClick={() => avancer(-1)}
              aria-label="Photo précédente"
              className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-3 rounded-full transition-colors"
            >
              <FaChevronLeft />
            </button>
            <button
              type="button"
              onClick={() => avancer(1)}
              aria-label="Photo suivante"
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-3 rounded-full transition-colors"
            >
              <FaChevronRight />
            </button>
            <span aria-live="polite" className="absolute bottom-3 right-3 bg-black/60 text-white text-sm px-3 py-1 rounded-full">
              {index + 1} / {photos.length}
            </span>
          </>
        )}
      </div>

      {plusieurs && (
        <div className="p-4 bg-gray-50 dark:bg-gray-800 grid grid-cols-4 md:grid-cols-6 gap-2">
          {photos.map((photo, i) => (
            <button
              key={photo}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Voir la photo ${i + 1}`}
              aria-current={i === index}
              className={`aspect-square bg-gray-200 dark:bg-gray-700 rounded overflow-hidden border-4 transition-opacity ${
                i === index ? 'border-blue-600' : 'border-transparent hover:opacity-75'
              }`}
            >
              <img src={photo} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
