import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AutoRefresh } from "@/components/shared/auto-refresh";
import { AuctionCheckout } from "@/components/shared/auction-checkout";
import { FoodPhotoGallery } from "@/components/shared/food-photo";
import { getAuctionDetail } from "@/lib/auction-queries";
import { buyerCanBuy } from "@/lib/buyer-eligibility";
import { requireDashboardUser } from "@/lib/guards";
import { formatMoney } from "@/lib/money";
import { paymentCurrency, paymentsMode } from "@/lib/payments";
import { isRealtimeConfigured } from "@/lib/realtime";
import { formatTimeLeft } from "@/lib/urgency";
import { CLASSIFICATION_LABELS } from "@/types/donation";

export const dynamic = "force-dynamic";

export default async function AuctionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await requireDashboardUser(["BUYER", "ADMIN"]);
  const detail = await getAuctionDetail(id, user.id);
  if (!detail) notFound();
  const { card: a, serverNowMs, myOrder, soldToSomeoneElse } = detail;
  const mode = paymentsMode();
  const currency = paymentCurrency();
  const open =
    a.status === "ACTIVE" &&
    new Date(a.expiresAt).getTime() > serverNowMs &&
    !soldToSomeoneElse &&
    !myOrder?.status.startsWith("AUTH");
  const mine =
    myOrder &&
    ["AUTHORIZED", "CAPTURE_REQUESTED", "CAPTURED"].includes(myOrder.status);
  const blocked =
    buyerCanBuy(user) ??
    (mode === "off" ? "Payments aren't set up on this server yet." : null);

  return (
    <main className="mx-auto w-full max-w-2xl space-y-5 px-4 pb-8 pt-4">
      <AutoRefresh everyMs={20000} />
      <Link
        href="/buyer"
        className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold text-forest transition-colors hover:bg-peach"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> All auctions
      </Link>

      <FoodPhotoGallery photos={a.photos} title={a.title} />

      <div>
        <h1 className="text-3xl font-extrabold">{a.title}</h1>
        <p className="text-sm text-ink/70">
          {a.donorName ?? "Donor"} · {a.quantityKg} kg · {a.servings} servings ·{" "}
          {CLASSIFICATION_LABELS[a.classification]}
        </p>
        <p className="text-sm text-ink/70">
          {formatTimeLeft(a.expiresAt)}
          {a.distanceKm !== null
            ? ` · ${a.distanceKm.toFixed(1)} km from you`
            : ""}
          {a.address ? ` · ${a.address}` : ""}
        </p>
      </div>

      {a.items.length > 0 && (
        <ul className="list-inside list-disc text-sm text-ink/70">
          {a.items.map((it, k) => (
            <li key={k}>
              {it.name} — {it.quantity}
            </li>
          ))}
        </ul>
      )}

      <p className="glass rounded-2xl p-3 text-sm text-ink/70">
        Starts at {formatMoney(a.startMinor, currency)}, falls by{" "}
        {formatMoney(a.stepMinor, currency)} every {a.intervalMinutes} minutes,
        never below {formatMoney(a.floorMinor, currency)}.
      </p>

      {mine ? (
        <div
          role="status"
          className="space-y-2 rounded-3xl bg-fresh/15 p-4 ring-2 ring-fresh/60"
        >
          <p className="font-display text-lg font-bold text-forest">
            You bought this for {formatMoney(myOrder!.amountMinor, currency)}.
          </p>
          <Link href="/buyer#purchases" className="btn-flame btn-sm">
            Go to my purchases
          </Link>
        </div>
      ) : open && (mode === "stripe" || mode === "mock") ? (
        <div className="glass-strong rounded-3xl p-5">
          <AuctionCheckout
            auctionId={a.id}
            serverNowMs={serverNowMs}
            realtime={isRealtimeConfigured()}
            currency={currency}
            mode={mode}
            blockedReason={blocked}
            pricing={{
              startMinor: a.startMinor,
              floorMinor: a.floorMinor,
              stepMinor: a.stepMinor,
              intervalMinutes: a.intervalMinutes,
              startsAtMs: a.startsAtMs,
            }}
          />
        </div>
      ) : (
        <p className="glass rounded-3xl border-dashed p-5 text-sm">
          {soldToSomeoneElse || a.status === "SOLD"
            ? "Someone else bought this batch."
            : a.status === "CANCELLED"
              ? "This auction ended and the food is now being given away free."
              : "This auction has ended."}
        </p>
      )}
    </main>
  );
}
