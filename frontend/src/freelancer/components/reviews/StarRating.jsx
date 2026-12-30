export default function StarRating({
  value = 0,
  onChange,
  readOnly = false,
  size = 'md',
  label = 'Rating',
}) {
  const starSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <div className="inline-flex items-center gap-0.5" role={readOnly ? 'img' : 'radiogroup'} aria-label={label}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        return (
          <button
            key={star}
            type="button"
            disabled={readOnly}
            onClick={() => !readOnly && onChange?.(star)}
            aria-label={`${star} star${star === 1 ? '' : 's'}`}
            className={`${readOnly ? 'cursor-default' : 'cursor-pointer transition-transform hover:scale-110'} focus:outline-none`}
          >
            <svg
              className={`${starSize} ${filled ? 'fill-amber-400 text-amber-400' : 'fill-none text-slate-300'}`}
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
