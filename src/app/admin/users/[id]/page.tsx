import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminUserActions } from "@/components/shared/admin-user-actions";
import { Pill } from "@/components/shared/status-badge";
import { getUserDetail } from "@/lib/admin-queries";
import { requireDashboardUser } from "@/lib/guards";
import { ROLE_LABEL } from "@/lib/routes";
import type { Role } from "@/types/roles";

export const dynamic = "force-dynamic";
const when = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
      }).format(new Date(iso))
    : "-";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireDashboardUser(["ADMIN"]);
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const u = await getUserDetail(id);
  if (!u) notFound();
  const canReview = u.role !== "ADMIN" && u.id !== admin.id;

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 pb-8 pt-4">
      <Link
        href="/admin/users"
        className="inline-flex rounded-full px-3 py-1.5 text-sm font-semibold text-forest transition-colors hover:bg-peach"
      >
        ← All accounts
      </Link>
      <div className="space-y-1">
        <h1 className="flex flex-wrap items-center gap-2 text-3xl font-extrabold">
          {u.organization ?? u.name ?? u.email}
          <Pill
            tone={
              u.status === "VERIFIED"
                ? "green"
                : u.status === "SUBMITTED"
                  ? "amber"
                  : u.status === "REJECTED"
                    ? "red"
                    : "gray"
            }
          >
            {u.status.replace("_", " ").toLowerCase()}
          </Pill>
          {!u.isActive && <Pill tone="red">Suspended</Pill>}
        </h1>
        <p className="text-sm text-ink/70">
          {ROLE_LABEL[u.role as Role] ?? u.role} · {u.email} · joined{" "}
          {when(u.createdAt)}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section
          className="space-y-2 glass-strong rounded-3xl p-4"
          aria-labelledby="det-h"
        >
          <h2 id="det-h" className="font-display text-lg font-bold text-forest">
            Details they submitted
          </h2>
          <dl className="grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1 text-sm">
            <dt className="text-ink/70">Contact name</dt>
            <dd>{u.name ?? "-"}</dd>
            <dt className="text-ink/70">Organisation</dt>
            <dd>{u.organization ?? "-"}</dd>
            <dt className="text-ink/70">Phone</dt>
            <dd>{u.phone ?? "-"}</dd>
            <dt className="text-ink/70">Address</dt>
            <dd>{u.address || "-"}</dd>
            <dt className="text-ink/70">Licence</dt>
            <dd>
              {u.licenseNumber
                ? `${u.licenseType ?? ""} ${u.licenseNumber}`.trim()
                : "None on file"}
            </dd>
            <dt className="text-ink/70">Licence file</dt>
            <dd>
              {u.licenseDocumentUrl ? (
                <a
                  href={u.licenseDocumentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  Open document
                </a>
              ) : (
                "Not uploaded"
              )}
            </dd>
            <dt className="text-ink/70">Activity</dt>
            <dd>
              {u.counts.donations} donations · {u.counts.deliveries} deliveries
              · {u.counts.disputesRaised} reports raised ·{" "}
              {u.counts.disputesAgainst} against
            </dd>
            {u.role === "VOLUNTEER" && (
              <>
                <dt className="text-ink/70">Points</dt>
                <dd>{u.rewardPoints}</dd>
              </>
            )}
          </dl>
          {u.reviewNote && (
            <p className="rounded-2xl bg-peach/60 p-3 text-sm">
              Last decision note: {u.reviewNote}
              <span className="block text-xs text-ink/70">
                {u.reviewedByName ?? "An admin"} · {when(u.reviewedAt)}
              </span>
            </p>
          )}
        </section>

        <AdminUserActions
          userId={u.id}
          status={u.status}
          isActive={u.isActive}
          hasLicense={!!u.licenseNumber}
          canReview={canReview}
        />
      </div>

      <section className="space-y-2" aria-labelledby="hist-h">
        <h2 id="hist-h" className="font-display text-lg font-bold text-forest">
          Licence audit history
        </h2>
        {u.audits.length === 0 ? (
          <p className="text-sm text-ink/70">Never audited.</p>
        ) : (
          <ul className="space-y-2">
            {u.audits.map((a) => (
              <li key={a.id} className="glass rounded-2xl p-3 text-sm">
                <p className="flex flex-wrap items-center gap-2">
                  <Pill tone={a.result === "PASSED" ? "green" : "red"}>
                    {a.result === "PASSED" ? "Passed" : "Failed"}
                  </Pill>
                  <span>{a.licenseNumber}</span>
                  <span className="text-ink/70">
                    {when(a.at)} · {a.auditor ?? "An admin"}
                  </span>
                </p>
                {a.note && <p className="mt-1">{a.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
      <Link href="/admin/users" className="btn-glass">
        Back to accounts
      </Link>
    </main>
  );
}
