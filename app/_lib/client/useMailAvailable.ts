'use client';

import { useEffect, useState } from 'react';

/** Whether the site can send email. False until known, so nothing appears that cannot work. */
export function useMailAvailable(): boolean {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let active = true;
    fetch('/api/auth/forgot-password')
      .then((response) => response.json())
      .then((result: { available?: boolean }) => {
        if (active) setAvailable(result.available === true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return available;
}
