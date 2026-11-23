'use client';

import { useEffect } from 'react';

declare global {
  interface Window {
    Tawk_API?: any;
    Tawk_LoadStart?: Date;
  }
}

const TAWK_PROPERTY_ID = '6ae11cdfe37bb13473c85a8f';
const TAWK_WIDGET_ID = '1k5vlhibv';
const TAWK_SCRIPT_ID = 'tawk-to-live-chat-script';

export function TawkToWidget() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Guard against loading duplicate Tawk.to scripts
    if (document.getElementById(TAWK_SCRIPT_ID)) {
      return;
    }

    // Initialize Tawk global variables
    window.Tawk_API = window.Tawk_API || {};
    window.Tawk_LoadStart = new Date();

    // Configure widget positioning so it does not collide with floating UI elements on mobile
    window.Tawk_API.customStyle = {
      zIndex: 9990,
      visibility: {
        desktop: {
          xOffset: 15,
          yOffset: 20,
          position: 'br', // bottom-right
        },
        mobile: {
          xOffset: 10,
          yOffset: 70, // Slight vertical offset to clear mobile bottom navigation and sticky CTA bars
          position: 'br',
        },
      },
    };

    // Inject the official Tawk.to asynchronous script
    const script = document.createElement('script');
    script.id = TAWK_SCRIPT_ID;
    script.async = true;
    script.src = `https://embed.tawk.to/${TAWK_PROPERTY_ID}/${TAWK_WIDGET_ID}`;
    script.charset = 'UTF-8';
    script.setAttribute('crossorigin', '*');

    // Insert before the first script tag
    const firstScript = document.getElementsByTagName('script')[0];
    if (firstScript && firstScript.parentNode) {
      firstScript.parentNode.insertBefore(script, firstScript);
    } else {
      document.head.appendChild(script);
    }

    return () => {
      // Do not destroy the script on route transitions so live chats stay persistently connected
    };
  }, []);

  return null;
}
