import { prisma } from '@/lib/db';
import { DropCard } from '@/components/student/DropCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { TiltGroup } from '@/components/shell/TiltGroup';
import { Users, Search, BadgeCheck, KeyRound } from 'lucide-react';
import { processExpiredDrops } from '@/lib/drop-expiry';
import { ensureDemoData } from '@/lib/demo-data';
import { getClock } from '@/lib/clock';
import { INVITE_MESSAGES } from '@/lib/invite-shared';

export const dynamic = 'force-dynamic';

export default async function DropsPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string }>;
}) {
  const { invite } = await searchParams;

  // Lazy expiry: drops past their cutoff drop out of this list as soon as anyone loads it.
  try {
    await ensureDemoData(prisma);
    await processExpiredDrops(prisma, getClock());
  } catch (error) {
    console.error('Lazy expiry failed:', error);
  }

  const drops = await prisma.drop.findMany({
    where: {
      status: {
        in: ['OPEN', 'THRESHOLD_REACHED'],
      },
    },
    include: {
      restaurant: {
        select: {
          name: true,
          cuisine: true,
          rating: true,
        },
      },
      pickupPoint: {
        select: {
          name: true,
          location: true,
        },
      },
    },
    orderBy: [
      { cutoffAt: 'asc' },
    ],
  });

  const campus = await prisma.campus.findFirst();

  const confirmed = drops.filter((d) => d.currentCount >= d.threshold).length;

  return (
    <main className="sq-page">
      <div className="sq-head sq-rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">{campus ? campus.name : 'Your campus'}</span>
          <h1>Live <span className="grad-text">group drops</span></h1>
          <p>Join a drop, split the delivery fee with everyone in it, collect with your pickup code.</p>
        </div>
        <div className="flex gap-3">
          <div className="glass rounded-2xl px-4 py-3 text-center min-w-[96px]">
            <div className="font-heading text-2xl font-extrabold grad-text leading-none">{drops.length}</div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mt-1">Open now</div>
          </div>
          <div className="glass rounded-2xl px-4 py-3 text-center min-w-[96px]">
            <div className="font-heading text-2xl font-extrabold text-emerald-600 leading-none">{confirmed}</div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mt-1">Confirmed</div>
          </div>
        </div>
      </div>

      {invite === 'invalid' && (
        <div role="alert" className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-sm font-semibold text-amber-900">
          {INVITE_MESSAGES.invalid} Here are the drops you can join right now.
        </div>
      )}

      {drops.length === 0 ? (
        <EmptyState
          icon={<Users size={56} strokeWidth={1.6} />}
          title="No active drops right now"
          description="New drops open through the day. Check back in a few minutes."
        />
      ) : (
        <TiltGroup className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {drops.map((drop, i) => (
            <DropCard key={drop.id} drop={drop as any} index={i} />
          ))}
        </TiltGroup>
      )}

      <section className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="How it works">
        {[
          { icon: Search, tone: 'tone-blue', t: 'Pick a drop', d: 'One restaurant, one pickup point, one cutoff time.' },
          { icon: Users, tone: 'tone-violet', t: 'Join and choose', d: 'Your delivery share is locked the moment you join.' },
          { icon: BadgeCheck, tone: 'tone-green', t: 'Drop confirms', d: 'Once the minimum joins, it goes to the kitchen. If it never fills, you are refunded.' },
          { icon: KeyRound, tone: 'tone-amber', t: 'Collect', d: 'Show your pickup code at the pickup point and take your order.' },
        ].map(({ icon: Icon, tone, t, d }, i) => (
          <div key={t} className="glass rounded-[20px] p-5 sq-rise" style={{ ['--d' as string]: `${200 + i * 80}ms` }}>
            <span className={`sq-ic sm ${tone}`}><Icon size={18} /></span>
            <h3 className="font-heading font-extrabold text-slate-800 mt-3">{t}</h3>
            <p className="text-[13px] font-medium text-slate-500 mt-1">{d}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
