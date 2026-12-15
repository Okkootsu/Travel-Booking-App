"use client";

import { Star } from "lucide-react";
import { useState } from "react";

interface StarRatingProps {
  totalStars?: number;
  value?: number;
  onRate?: (rating: number) => void;
}

export default function StarRating({
  totalStars = 5,
  value = 0,
  onRate,
}: StarRatingProps) {
  const [hover, setHover] = useState<number>(0);

  const handleClick = (starValue: number) => {
    const nextValue = value === starValue ? 0 : starValue;
    onRate?.(nextValue);
  };

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: totalStars }, (_, index) => {
        const starValue = index + 1;
        const isFilled = starValue <= (hover || value);

        return (
          <button
            key={starValue}
            type="button"
            onClick={() => handleClick(starValue)}
            onMouseEnter={() => setHover(starValue)}
            onMouseLeave={() => setHover(0)}
            aria-label={`${starValue} ${starValue === 1 ? "star" : "stars"}`}
            aria-pressed={value === starValue}
            className="rounded p-0.5 transition-transform hover:scale-110 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3B59]"
          >
            <Star
              className={`h-5 w-5 transition-colors ${
                isFilled
                  ? "fill-amber-400 text-amber-400"
                  : "fill-transparent text-slate-300"
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
