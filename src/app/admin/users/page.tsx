import Link from "next/link";
import { UsersGrid } from "@/components/shared/users-grid";
import {
  USER_FILTERS,
  USER_SORTS,
  listUsers,
  parseGridQuery,
} from "@/lib/admin-queries";
import { requireDashboardUser } from "@/lib/guards";

export const dynamic = "force-dynamic";
export const metadata = { title: "Accounts - FoodLink admin" };

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardUser(["ADMIN"]);
  const state = parseGridQuery(await searchParams, {
    sorts: USER_SORTS,
    defaultSort: "createdAt",
    filters: USER_FILTERS,
  });
  const { rows, total } = await listUsers(state);
  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 pb-8 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Accounts</h1>
          <p className="text-sm text-ink/70">
            Approve new NGOs and partners, check licences and suspend accounts.
          </p>
        </div>
        <Link href="/admin/users?status=SUBMITTED" className="btn-glass">
          Waiting for review
        </Link>
      </div>
      <UsersGrid rows={rows} total={total} state={state} />
      <Link href="/admin" className="btn-glass">
        Back to admin
      </Link>
    </main>
  );
}
