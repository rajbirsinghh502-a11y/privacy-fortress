import { useEffect, useRef, useState } from 'react';

interface ClockState {
  hours: string;
  minutes: string;
  seconds: string;
  ampm: string;
  dateString: string;
}

function getClockState(): ClockState {
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hours12 = h % 12 || 12;
  const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const months = [
    'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
  ];
  const dateString = `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}`;
  return {
    hours: String(hours12).padStart(2, '0'),
    minutes: String(m).padStart(2, '0'),
    seconds: String(s).padStart(2, '0'),
    ampm,
    dateString,
  };
}

export function useClock(): ClockState {
  const [state, setState] = useState<ClockState>(getClockState);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const now = new Date();
    const msUntilNextSecond = 1000 - now.getMilliseconds();

    const timeout = setTimeout(() => {
      setState(getClockState());
      intervalRef.current = setInterval(() => {
        setState(getClockState());
      }, 1000);
    }, msUntilNextSecond);

    return () => {
      clearTimeout(timeout);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return state;
}
