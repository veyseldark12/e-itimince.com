// src/components/FilterBar.jsx
// Filtre çubuğu: masaüstünde satır içi, mobilde alt bottom-sheet.

import { useState } from 'react';
import { FaFilter, FaTimes } from 'react-icons/fa';

export function FilterBar({ children, resultCount }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Masaüstü: normal araç çubuğu */}
      <div className="toolbar hide-mobile-sm">{children}</div>

      {/* Mobil: tetikleyici buton */}
      <div className="only-mobile-sm mb-16">
        <button
          type="button"
          className="btn btn-outline filter-trigger"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
        >
          <FaFilter /> Filtreler
          {typeof resultCount === 'number' && (
            <span className="nav-badge" style={{ marginLeft: 6 }}>{resultCount}</span>
          )}
        </button>
      </div>

      {/* Mobil: bottom-sheet */}
      {open && (
        <div className="sheet-overlay" onClick={() => setOpen(false)}>
          <div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Filtreler"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-head">
              <h3 className="block-title" style={{ margin: 0 }}>Filtreler</h3>
              <button className="sheet-close" onClick={() => setOpen(false)} aria-label="Kapat">
                <FaTimes />
              </button>
            </div>

            <div className="sheet-body">{children}</div>

            <div className="sheet-foot">
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => setOpen(false)}
              >
                Sonuçları Gör{typeof resultCount === 'number' ? ` (${resultCount})` : ''}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default FilterBar;
