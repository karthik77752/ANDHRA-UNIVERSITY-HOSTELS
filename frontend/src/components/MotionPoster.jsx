import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

export default function MotionPoster() {
  const [visible, setVisible] = useState(true);
  const [fadingOut, setFadingOut] = useState(false);

  function closePoster() {
    setFadingOut(true);
    setTimeout(() => setVisible(false), 500);
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      closePoster();
    }, 3600);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-4 bg-[#1B2A4A]/95 backdrop-blur-md transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="dialog"
      aria-label="Andhra University Centenary Celebration Motion Poster"
    >
      <div className="max-w-xl w-full flex flex-col items-center text-center animate-poster-reveal">
        <div className="relative rounded-3xl overflow-hidden shadow-2xl border-2 border-[#C9A227]/70 bg-white p-2 sm:p-3 animate-poster-float">
          <div className="relative overflow-hidden rounded-2xl">
            <img
              src="/images/au-100-poster.jpg"
              alt="Andhra University 100 Years (1926-2026) — A Century of Excellence"
              className="w-full max-h-[62vh] object-contain block"
            />
            <div
              className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent pointer-events-none animate-shimmer"
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="mt-5 w-full max-w-sm space-y-3">
          <p className="text-xs sm:text-sm font-medium tracking-wider uppercase text-[#E6D59C]">
            ANDHRA UNIVERSITY HOSTELS • 1926 – 2026
          </p>

          <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
            <div className="h-full bg-[#C9A227] rounded-full animate-progress-fill" />
          </div>

          <button
            type="button"
            onClick={closePoster}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C9A227] hover:bg-[#b8921f] text-[#1B2A4A] font-semibold text-xs sm:text-sm transition-colors cursor-pointer shadow-md"
          >
            Enter Hostel Portal
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
