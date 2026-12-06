import React from 'react';
import { Search, X } from 'lucide-react';

export function SearchBar({ value, onChange, placeholder = 'Search by ID (GT-1001), mobile number, name or ride...' }) {
  return (
    <div style={{ position: 'relative', marginBottom: 14 }}>
      <Search
        size={16}
        style={{
          position: 'absolute',
          left: 12,
          top: '50%',
          transform: 'translateY(-50%)',
          color: '#6b7280',
        }}
      />
      <input
        className="input"
        style={{ marginTop: 0, paddingLeft: 36, paddingRight: value ? 34 : 12 }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          style={{
            position: 'absolute',
            right: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            color: '#6b7280',
          }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
