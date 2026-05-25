import React, { useEffect, useState } from 'react';
import placeholderImage from '../assets/image-placeholder.svg';

interface ImageWithFallbackProps {
  src?: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  fallbackSrc?: string;
  onLoad?: () => void;
}

// Use a local SVG placeholder to avoid remote download failures
const DEFAULT_FALLBACK = placeholderImage;

const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt,
  className,
  style,
  fallbackSrc = DEFAULT_FALLBACK,
  onLoad,
}) => {
  const [imageSrc, setImageSrc] = useState<string>(src || fallbackSrc);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);

  const preloadImage = (url: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.loading = 'lazy' as any;
      img.src = url;

      const timeout = window.setTimeout(() => {
        img.src = '';
        reject(new Error('Image load timeout'));
      }, 12000);

      img.onload = () => {
        window.clearTimeout(timeout);
        resolve(url);
      };

      img.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('Image failed to load'));
      };
    });
  };

  useEffect(() => {
    let mounted = true;
    const targetUrl = src || fallbackSrc;

    setIsLoading(true);
    setHasError(false);

    const loadImage = async () => {
      try {
        const loadedUrl = await preloadImage(targetUrl);
        if (!mounted) return;
        setImageSrc(loadedUrl);
        setIsLoading(false);
        setHasError(false);
      } catch {
        if (!mounted) return;
        if (targetUrl !== fallbackSrc) {
          try {
            await preloadImage(fallbackSrc);
            if (!mounted) return;
            setImageSrc(fallbackSrc);
            setIsLoading(false);
            setHasError(false);
          } catch {
            if (!mounted) return;
            setImageSrc(fallbackSrc);
            setIsLoading(false);
            setHasError(true);
          }
        } else {
          setImageSrc(fallbackSrc);
          setIsLoading(false);
          setHasError(true);
        }
      }
    };

    loadImage();

    return () => {
      mounted = false;
    };
  }, [src, fallbackSrc]);

  const handleLoad = () => {
    setIsLoading(false);
    setHasError(false);
    onLoad?.();
  };

  const handleError = () => {
    if (imageSrc !== fallbackSrc) {
      setImageSrc(fallbackSrc);
      setHasError(true);
      setIsLoading(false);
    } else {
      setHasError(true);
      setIsLoading(false);
    }
  };

  return (
    <div className={`image-fallback-wrapper ${className || ''}`} style={style}>
      {isLoading && <div className="image-placeholder-skeleton" />}
      <img
        src={imageSrc || fallbackSrc}
        alt={alt}
        className={`image-with-fallback ${isLoading ? 'hidden' : ''}`}
        onLoad={handleLoad}
        onError={handleError}
      />
    </div>
  );
};

export default ImageWithFallback;
