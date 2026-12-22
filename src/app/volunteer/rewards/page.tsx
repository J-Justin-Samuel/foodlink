import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Medal, Trophy } from "lucide-react";
import { CertificateButton } from "@/components/shared/certificate-button";
import { db } from "@/db";
import { certificates } from "@/db/schema";
import { requireDashboardUser } from "@/lib/guards";
import { getLeaderboard } from "@/lib/leaderboard";
import {
  PERIODS,
  isPeriod,
  periodLabel,
  type Period,
} from "@/lib/reward-points";
import { getMyRewards } from "@/lib/rewards";

export const dynamic = "force-dynamic";
export const metadata = { title: "Rewards - FoodLink" };

const REASON: Record<string, string> = {
  DELIVERY_COMPLETED: "Delivery completed",
  QUALITY_VERIFIED: "Food quality verified",
  PENALTY: "Penalty after a report",
  MANUAL_ADJUSTMENT: "Adjustment by FoodLink",
};
const when = (d: Date | string) =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(d));

export default async function RewardsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const sp = await searchParams;
  const user = await requireDashboardUser(["VOLUNTEER", "ADMIN"]);
  const period: Period = isPeriod(sp.period) ? sp.period : "month";
  const isVolunteer = user.role === "VOLUNTEER";
  const [mine, board, certs] = await Promise.all([
    getMyRewards(user.id),
    getLeaderboard(period, 10, isVolunteer ? user.id : null),
    db
      .select()
      .from(certificates)
      .where(eq(certificates.userId, user.id))
      .orderBy(desc(certificates.issuedAt))
      .limit(20),
  ]);
  const kg = mine.foodKgHundredths / 100;

  return (
    <main className="mx-auto w-full max-w-3xl space-y-7 px-4 pb-8 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">Rewards</h1>
          <p className="text-sm text-ink/70">
            Points for every delivery, with a bonus when the food passes the
            quality scan.
          </p>
        </div>
        <Link href="/volunteer/discover" className="btn-flame btn-sm">
          Find pickups
        </Link>
      </div>

      <ul className="grid gap-4 sm:grid-cols-3">
        {[
          {
            v: mine.points.toLocaleString("en-IN"),
            l: "points",
            e: "⭐",
            hot: true,
          },
          { v: String(mine.deliveries), l: "deliveries", e: "🚲", hot: false },
          {
            v: kg.toLocaleString("en-IN", { maximumFractionDigits: 1 }),
            l: "kg of food moved",
            e: "🥗",
            hot: false,
          },
        ].map((t) => (
          <li
            key={t.l}
            className={`lift relative overflow-hidden rounded-3xl p-5 ring-1 ring-black/5 ${t.hot ? "bg-gradient-to-br from-flame/90 to-[#fb923c] text-ink" : "bg-gradient-to-br from-peach to-white"}`}
          >
            <span aria-hidden className="absolute right-4 top-3 text-3xl">
              {t.e}
            </span>
            <p
              className={`font-display text-4xl font-extrabold ${t.hot ? "text-ink" : "text-forest"}`}
            >
              {t.v}
            </p>
            <p className="text-sm font-medium text-ink/80">{t.l}</p>
          </li>
        ))}
      </ul>

      <section className="space-y-3" aria-labelledby="lb-h">
        <h2 id="lb-h" className="flex items-center gap-2 text-xl font-bold">
          <Trophy className="h-5 w-5 text-flame" aria-hidden /> Leaderboard
        </h2>
        <nav
          aria-label="Leaderboard period"
          className="glass inline-flex gap-1 rounded-full p-1"
        >
          {PERIODS.map((p) => (
            <Link
              key={p}
              href={`/volunteer/rewards?period=${p}`}
              aria-current={p === period ? "page" : undefined}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${p === period ? "bg-flame text-ink shadow-md" : "text-ink/70 hover:bg-peach"}`}
            >
              {periodLabel[p]}
            </Link>
          ))}
        </nav>
        {board.top.length === 0 ? (
          <p className="glass rounded-3xl border-dashed p-6 text-center text-sm">
            No points yet{" "}
            {period === "day"
              ? "today"
              : period === "month"
                ? "this month"
                : ""}
            . The first delivery puts you on the board.
          </p>
        ) : (
          <ol className="glass-strong divide-y divide-black/5 overflow-hidden rounded-3xl">
            {board.top.map((r) => (
              <li
                key={r.userId}
                className={`flex items-center gap-3 px-4 py-3 text-sm ${r.userId === user.id ? "bg-peach font-bold" : ""}`}
              >
                <span className="grid w-8 place-items-center tabular-nums">
                  {r.rank <= 3 ? (
                    <Medal
                      className={`h-5 w-5 ${r.rank === 1 ? "text-flame" : r.rank === 2 ? "text-slate-400" : "text-amber-700"}`}
                      aria-label={`Rank ${r.rank}`}
                    />
                  ) : (
                    r.rank
                  )}
                </span>
                <span className="flex-1 truncate">
                  {r.name}
                  {r.userId === user.id ? " (you)" : ""}
                </span>
                <span className="tabular-nums">
                  {r.points.toLocaleString("en-IN")} pts
                </span>
              </li>
            ))}
          </ol>
        )}
        {board.me && !board.top.some((r) => r.userId === user.id) && (
          <p className="text-sm">
            You are ranked <strong>{board.me.rank}</strong> with{" "}
            {board.me.points.toLocaleString("en-IN")} points.
          </p>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="hist-h">
        <h2 id="hist-h" className="text-xl font-bold">
          Recent points
        </h2>
        {mine.recent.length === 0 ? (
          <p className="text-sm text-ink/70">
            Nothing yet. Points appear when a delivery is confirmed at the NGO.
          </p>
        ) : (
          <ul className="glass-strong divide-y divide-black/5 overflow-hidden rounded-3xl">
            {mine.recent.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm"
              >
                <span>
                  {REASON[e.reason] ?? e.reason}
                  {e.title && <span className="text-ink/70"> · {e.title}</span>}
                  <span className="block text-xs text-ink/70">
                    {when(e.at)}
                  </span>
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-bold tabular-nums ${e.points < 0 ? "bg-red-100 text-destructive" : "bg-fresh/15 text-forest"}`}
                >
                  {e.points > 0 ? "+" : ""}
                  {e.points}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="cert-h">
        <h2 id="cert-h" className="text-xl font-bold">
          Certificates
        </h2>
        <p className="text-sm text-ink/70">
          A PDF with a QR code. Anyone who scans it sees on FoodLink whether it
          is genuine.
        </p>
        {isVolunteer ? (
          <CertificateButton
            disabled={mine.deliveries === 0}
            hint={
              mine.deliveries === 0 ? "Complete a delivery first." : undefined
            }
          />
        ) : (
          <p className="text-sm text-ink/70">
            Only volunteers earn certificates.
          </p>
        )}
        {certs.length > 0 && (
          <ul className="glass-strong divide-y divide-black/5 overflow-hidden rounded-3xl">
            {certs.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm"
              >
                <span>
                  <span className="font-medium">{c.serial}</span>
                  <span className="block text-xs text-ink/70">
                    {c.deliveriesCount} deliveries · {when(c.issuedAt)}
                    {c.revokedAt ? " · withdrawn" : ""}
                  </span>
                </span>
                {c.revokedAt ? (
                  <span className="text-sm text-ink/70">Withdrawn</span>
                ) : (
                  <a
                    href={`/api/certificates/${c.id}/pdf`}
                    className="btn-flame btn-sm"
                    download
                  >
                    Download PDF
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <Link href="/volunteer" className="btn-glass">
        Back to volunteer home
      </Link>
    </main>
  );
}
