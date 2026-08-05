import React, { useState, useEffect } from 'react';
import { Post } from '../types';

export const TVLoopView: React.FC = () => {
  const [slides, setSlides] = useState<Post[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    // Fetch published posts
    fetch('/api/posts')
      .then(res => res.json())
      .then(data => {
        const published = data.filter((p: Post) => p.status === 'published');
        setSlides(published);
      });
  }, []);

  useEffect(() => {
    if (slides.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % slides.length);
    }, 8000); // 8 seconds per slide
    return () => clearInterval(interval);
  }, [slides]);

  if (slides.length === 0) {
    return <div className="h-screen w-screen bg-[#134027] flex items-center justify-center text-white text-3xl font-bold">Načítava sa TV Slučka...</div>;
  }

  const currentSlide = slides[currentIndex];
  // prefer FB variant for 16:9 or IG if FB doesn't exist
  const variant = currentSlide.variants?.['FB'] || currentSlide.variants?.['IG'] || Object.values(currentSlide.variants || {})[0];

  return (
    <div className="h-screen w-screen bg-black overflow-hidden flex items-center justify-center relative">
      {variant?.mediaUrl && (
        <img src={variant.mediaUrl} alt="TV Slide" className="absolute inset-0 w-full h-full object-cover opacity-60" />
      )}
      <div className="z-10 bg-white/90 p-12 rounded-3xl shadow-2xl max-w-4xl text-center">
        <h1 className="text-4xl font-extrabold text-[#134027] mb-6 leading-tight whitespace-pre-wrap">
          {variant?.caption || 'Novinka na klinike'}
        </h1>
        {currentSlide.overlayText && (
          <div className="bg-[#D4AF37] text-slate-900 px-6 py-3 rounded-full font-bold text-2xl inline-block mt-4">
            {currentSlide.overlayText}
          </div>
        )}
      </div>
      
      {/* Footer Branding */}
      <div className="absolute bottom-8 left-8 right-8 flex justify-between items-end z-20">
        <div className="bg-[#134027] text-white px-8 py-4 rounded-2xl shadow-xl flex items-center gap-4">
           <span className="font-black text-3xl">OpenVPM <span className="text-[#D4AF37]">Veterinary</span></span>
        </div>
        <div className="text-white text-xl font-bold bg-black/50 px-6 py-3 rounded-xl backdrop-blur-sm">
          Sledujte nás na instagrame
        </div>
      </div>
    </div>
  );
};
