import React, { createContext, useContext, useEffect, useState } from 'react';
import defaultContent from '../../../shared/defaultContent.json';

// The admin area lives in the separate CMS portal (admin/ app, served by Express at /cms)
export const CMS_URL = import.meta.env.DEV ? 'http://localhost:3002/cms/' : '/cms/';

// Website text and images are edited in the CMS portal and served by GET /api/content.
// The bundled defaults render instantly and act as a fallback if the API is unreachable.
const ContentContext = createContext(defaultContent);

export function ContentProvider({ children }) {
  const [content, setContent] = useState(defaultContent);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/content')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && data.content) setContent(data.content);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return <ContentContext.Provider value={content}>{children}</ContentContext.Provider>;
}

export function useContent() {
  return useContext(ContentContext);
}

// Renders text with *italic* and **bold** markers typed in the CMS.
export function RichText({ text }) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>;
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}
