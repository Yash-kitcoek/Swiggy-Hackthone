import Link from 'next/link';
import { MapPin, Star, Users, ArrowRight } from 'lucide-react';
import { CountdownTimer } from './CountdownTimer';
import { DropStatus } from '@/lib/types';
import clsx from 'clsx';

interface DropCardProps {
  drop: {
    id: string;
    name: string;
    description: string | null;
    status: DropStatus;
    currentCount: number;
    threshold: number;
    capacity: number;
    cutoffAt: Date;
    pickupAt: Date;
    restaurant: {
      name: string;
      cuisine: string;
      rating: number;
    };
    pickupPoint: {
      name: string;
      location: string;
    };
    priceTiers: Array<{ minStudents: number; pricePerPerson: number }>;
  };
  index?: number;
}

const STATUS_LABEL: Partial<Record<DropStatus, string>> = {
  OPEN: 'Open',
  THRESHOLD_REACHED: 'Confirmed',
  EXPIRED: 'Expired',
};

// Restaurant → gradient tile tone, so the grid isn't one flat colour.
function toneFor(name: string) {
  const n = name.toLowerCase();
  if (n.includes('domino')) return 'tone-blue';
  if (n.includes('mcdonald')) return 'tone-amber';
  if (n.includes('kfc')) return 'tone-red';
  return 'tone-violet';
}

export function DropCard({ drop, index = 0 }: DropCardProps) {
  const isActive = drop.status === 'OPEN' || drop.status === 'THRESHOLD_REACHED';
  const tiers = Array.isArray(drop.priceTiers) ? drop.priceTiers : [];
  const currentTier = [...tiers]
    .sort((a, b) => b.minStudents - a.minStudents)
    .find((t) => drop.currentCount >= t.minStudents) || tiers[0];
  const bestTier = [...tiers].sort((a, b) => a.pricePerPerson - b.pricePerPerson)[0];

  const progress = Math.min(100, (drop.currentCount / Math.max(1, drop.capacity)) * 100);
  const thresholdAt = Math.min(100, (drop.threshold / Math.max(1, drop.capacity)) * 100);
  const reached = drop.currentCount >= drop.threshold;
  const toGo = Math.max(0, drop.threshold - drop.currentCount);

  return (
    <Link
      href={`/drops/${drop.id}`}
      className={clsx('group block relative glass rounded-[22px] p-5 sq-tilt sq-rise', !isActive && 'opacity-60')}
      style={{ ['--d' as string]: `${index * 70}ms` }}
      data-tilt
    >
      <span className="sq-glare" aria-hidden="true" />
      <div className="flex items-start gap-3.5">
        <span className={clsx('sq-ic', toneFor(drop.restaurant.name))} aria-hidden="true">
          <span className="font-heading text-lg font-extrabold">{drop.restaurant.name.charAt(0)}</span>
        </span>
        <div className="flex-1 min-w-0">
          <h3 className="font-heading text-[17px] font-extrabold text-slate-800 leading-snug truncate">{drop.name}</h3>
          <div className="text-[13px] font-semibold text-slate-500 flex items-center gap-1.5 mt-0.5">
            {drop.restaurant.name} · {drop.restaurant.cuisine}
            <span className="inline-flex items-center gap-0.5 text-amber-600"><Star size={12} fill="currentColor" />{drop.restaurant.rating}</span>
          </div>
        </div>
        <span
          className={clsx(
            'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold border',
            reached ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-blue-50 text-blue-700 border-blue-200'
          )}
        >
          {STATUS_LABEL[drop.status] ?? drop.status}
        </span>
      </div>

      {drop.description && <p className="text-[13px] text-slate-500 font-medium mt-3 line-clamp-2">{drop.description}</p>}

      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-extrabold uppercase tracking-[.12em] text-slate-400">Delivery share now</div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-heading text-[28px] font-extrabold grad-text leading-none">₹{currentTier?.pricePerPerson ?? '–'}</span>
            <span className="text-sm font-semibold text-slate-500">/person</span>
          </div>
        </div>
        {bestTier && currentTier && bestTier.pricePerPerson < currentTier.pricePerPerson && (
          <div className="text-right text-[12px] font-bold text-slate-500">
            drops to <span className="text-primary-600">₹{bestTier.pricePerPerson}</span>
            <br />at {bestTier.minStudents} people
          </div>
        )}
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-[13px] font-bold mb-2">
          <span className="inline-flex items-center gap-1.5 text-slate-700"><Users size={14} />{drop.currentCount}/{drop.capacity} joined</span>
          <span className={reached ? 'text-emerald-600' : 'text-primary-600'}>
            {reached ? 'Minimum reached' : `${toGo} more to confirm`}
          </span>
        </div>
        <div className={clsx('sq-meter relative', reached && 'done')}>
          <i style={{ width: `${progress}%` }} />
          <span className="absolute top-0 bottom-0 w-0.5 bg-slate-400/70" style={{ left: `${thresholdAt}%` }} aria-hidden="true" />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-slate-200/70">
        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-500 min-w-0">
          <MapPin size={14} className="shrink-0" /><span className="truncate">{drop.pickupPoint.name}</span>
        </span>
        <span className="inline-flex items-center gap-3">
          {isActive && <CountdownTimer targetDate={drop.cutoffAt} />}
          <ArrowRight size={18} className="text-primary-500 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}
