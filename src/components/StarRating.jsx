import React, { useState } from 'react';
import { Star } from 'lucide-react';

function StarRating({ rating = 0, onChange = null, size = 20 }) {
  const [hoverRating, setHoverRating] = useState(0);
  const isInteractive = onChange !== null;

  return (
    <div style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const fillStatus = hoverRating >= starIndex || (hoverRating === 0 && rating >= starIndex);
        
        return (
          <Star
            key={starIndex}
            size={size}
            style={{
              cursor: isInteractive ? 'pointer' : 'default',
              fill: fillStatus ? 'var(--warning)' : 'transparent',
              color: fillStatus ? 'var(--warning)' : 'var(--text-muted)',
              transition: 'transform var(--transition-fast), color var(--transition-fast), fill var(--transition-fast)',
              filter: fillStatus ? 'drop-shadow(0 0 4px var(--warning-glow))' : 'none'
            }}
            onClick={() => {
              if (isInteractive) {
                onChange(starIndex);
              }
            }}
            onMouseEnter={() => {
              if (isInteractive) {
                setHoverRating(starIndex);
              }
            }}
            onMouseLeave={() => {
              if (isInteractive) {
                setHoverRating(0);
              }
            }}
          />
        );
      })}
    </div>
  );
}

export default StarRating;
