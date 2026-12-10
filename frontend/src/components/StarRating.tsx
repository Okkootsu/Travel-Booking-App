"use client";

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
    <div style={{ display: "flex", gap: "4px" }}>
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
            aria-label={`${starValue} yıldız`}
            aria-pressed={value === starValue}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 0,
              fontSize: "28px",
              color: isFilled ? "#facc15" : "#d1d5db",
              transition: "color 150ms",
            }}
          >
            ★
          </button>
        );
      })}
    </div>
  );
}
