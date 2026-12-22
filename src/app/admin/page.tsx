import Link from "next/link";
import { ArrowRight, Ban, BadgeAlert, Flag, UserCheck } from "lucide-react";
import { adminOverview } from "@/lib/admin-queries";
import { requireDashboardUser } from "@/lib/guards";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireDashboardUser(["ADMIN"]);
  const o = await adminOverview();
  const cards = [
    {
      n: o.pendingReviews,
      label: "Accounts waiting for review",
      href: "/admin/users?status=SUBMITTED",
      cta: "Review accounts",
      urgent: o.pendingReviews > 0,
      icon: UserCheck,
    },
    {
      n: o.openDisputes,
      label: "Open reported problems",
      href: "/admin/disputes?status=OPEN",
      cta: "Handle reports",
      urgent: o.openDisputes > 0,
      icon: Flag,
    },
    {
      n: o.failedAudits,
      label: "Accounts with a failed licence audit",
      href: "/admin/users?audit=FAILED",
      cta: "See accounts",
      urgent: false,
      icon: BadgeAlert,
    },
    {
      n: o.suspended,
      label: "Suspended accounts",
      href: "/admin/users?active=no",
      cta: "See accounts",
      urgent: false,
      icon: Ban,
    },
  ];
  return (
    <main className="mx-auto w-full max-w-5xl space-y-7 px-4 pb-8 pt-4">
      <div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Admin</h1>
        <p className="mt-1 text-sm text-ink/70">
          {o.users} accounts on FoodLink.
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <li key={c.label}>
            <Link
              href={c.href}
              className={`lift group flex h-full items-center justify-between gap-4 rounded-3xl p-5 ${c.urgent ? "bg-gradient-to-br from-flame/90 to-[#fb923c] text-ink" : "glass-strong"}`}
            >
              <span className="flex items-center gap-4">
                <span
                  className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${c.urgent ? "bg-white/50" : "bg-peach text-flame"}`}
                >
                  <c.icon className="h-6 w-6" aria-hidden />
                </span>
                <span>
                  <span
                    className={`block font-display text-4xl font-extrabold ${c.urgent ? "text-ink" : "text-forest"}`}
                  >
                    {c.n}
                  </span>
                  <span className="block text-sm font-medium">{c.label}</span>
                </span>
              </span>
              <span className="hidden shrink-0 items-center gap-1 text-sm font-bold sm:inline-flex">
                {c.cta}{" "}
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-1"
                  aria-hidden
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Link href="/admin/users" className="btn-glass">
          All accounts
        </Link>
        <Link href="/admin/disputes" className="btn-glass">
          All reports
        </Link>
        <Link href="/admin/impact" className="btn-glass">
          Impact and reports
        </Link>
      </div>
    </main>
  );
}
