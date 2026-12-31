"use client";

import { useEffect, useState } from "react";

export default function Countdown({ target }: { target: string }) {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);

  useEffect(() => {
    const end = new Date(target).getTime();
    const tick = () => setRemainingMs(end - Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [target]);

  if (remainingMs === null) return null;
  if (remainingMs <= 0) return <span className="countdown ended num">종료</span>;

  const pad = (n: number) => String(n).padStart(2, "0");
  const totalSec = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const text = days > 0
    ? `${days}일 ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

  return <span className="countdown num">{text} 남음</span>;
}
