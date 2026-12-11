import { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full bg-gradient-to-br from-zinc-100 via-zinc-200/70 to-zinc-100 flex flex-col items-center justify-center p-4 text-center text-zinc-500"
      >
        <ImageIcon className="w-6 h-6 mb-2 text-zinc-400" aria-hidden="true" />
        {fallbackLabel && (
          <span className="text-xs font-medium text-zinc-500 max-w-[16rem] truncate">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
