'use client';

import React, { useEffect } from 'react';
import Intercom from '@intercom/messenger-js-sdk';

export default function IntercomChat() {
  useEffect(() => {
    Intercom({
      app_id: process.env.NEXT_PUBLIC_INTERCOM_APP_ID || 'jzfoya56',
    });
  }, []);

  return null; // This component doesn't render anything visible
}