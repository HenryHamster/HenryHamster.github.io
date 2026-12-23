'use client';

import { useEffect } from 'react';

// Starts the live blocks in a post. Each one is a folder in public/demos/ with a demo.js module
// that finds its own [data-demo] element.
export function DemoLoader() {
  useEffect(() => {
    for (const block of document.querySelectorAll<HTMLElement>('[data-demo]')) {
      const src = `${block.dataset.demo}/demo.js`;
      if (document.querySelector(`script[src="${src}"]`)) continue;
      const script = document.createElement('script');
      script.type = 'module';
      script.src = src;
      document.body.appendChild(script);
    }
  }, []);

  return null;
}
