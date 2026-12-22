import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import { AutoRefresh } from "@/components/shared/auto-refresh";
import { FoodPhoto } from "@/components/shared/food-photo";
import {
  EmptyState,
  NextStep,
  QuickLinks,
  StatTiles,
} from "@/components/shared/hub";
import { LivePrice } from "@/components/shared/live-price";
import { OtpForm } from "@/components/shared/otp-form";
import { DeliveryStatus } from "@/components/shared/status-badge";
import { confirmDropoff } from "@/lib/actions/deliveries";
import { getBuyerOrders, listLiveAuctions } from "@/lib/auction-queries";
import { requireDashboardUser } from "@/lib/guards";
import { formatMoney } from "@/lib/money";
import { paymentCurrency } from "@/lib/payments";
import { getNgoBoard } from "@/lib/queries";
import { isRealtimeConfigured } from "@/lib/realtime";
import { canTrackStatus } from "@/lib/tracking-queries";
import { formatTimeLeft } from "@/lib/urgency";
import { CLASSIFICATION_LABELS } from "@/types/donation";

export const dynamic = "force-dynamic";

export default async function BuyerHomePage() {
  const user = await requireDashboardUser(["BUYER", "ADMIN"]);
  const [{ serverNowMs, auctions }, orders, deliveries] = await Promise.all([
    listLiveAuctions(user.id),
    getBuyerOrders(user.id),
    getNgoBoard(user.id),
  ]);
  const realtime = isRealtimeConfigured();
  const currency = paymentCurrency();
  const byAuctionDelivery = new Map(deliveries.map((d) => [d.id, d]));
  const waiting = orders.some(
    (o) => o.status === "AUTHORIZED" || o.status === "CAPTURE_REQUESTED",
  );
  const arrived = orders.filter((o) => {
    const run = o.deliveryId ? byAuctionDelivery.get(o.deliveryId) : undefined;
    return run && (run.status === "PICKED_UP" || run.status === "EN_ROUTE");
  });
  const inProgress = orders.filter((o) => o.status === "AUTHORIZED").length;
  const paid = orders.filter(
    (o) => o.status === "CAPTURED" || o.status === "CAPTURE_REQUESTED",
  ).length;

  return (
    <main className="mx-auto w-full max-w-4xl space-y-8 px-4 pb-8 pt-4">
      <AutoRefresh everyMs={waiting ? 8000 : 30000} />

      <header>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Buyer home</h1>
        <p className="mt-1 max-w-xl text-sm text-ink/70">
          Surplus food at falling prices. Look at the photo, pick a moment to
          buy, and pay only when it arrives.
        </p>
      </header>

      {arrived.length > 0 ? (
        <NextStep
          tone="urgent"
          title={`Your food is on its way: ${arrived[0].title}`}
          body="When the volunteer arrives, enter their drop-off code to take the food and pay."
          href="#purchases"
          cta="Enter drop-off code"
        />
      ) : auctions.length > 0 ? (
        <NextStep
          title={`${auctions.length} auction${auctions.length > 1 ? "s are" : " is"} running now`}
          body="Prices fall every few minutes. Buy early for certainty or wait for a lower price."
          href="#auctions"
          cta="See auctions"
        />
      ) : null}

      <StatTiles
        items={[
          { value: auctions.length, label: "Live auctions", href: "#auctions" },
          { value: inProgress, label: "Awaiting delivery", href: "#purchases" },
          { value: paid, label: "Completed", href: "#purchases" },
          {
            value: orders.length,
            label: "Purchases in total",
            href: "#purchases",
          },
        ]}
      />

      <section
        id="auctions"
        className="scroll-mt-20 space-y-4"
        aria-labelledby="auc-h"
      >
        <h2 id="auc-h" className="text-2xl font-extrabold">
          Surplus food auctions
        </h2>
        {auctions.length === 0 && (
          <EmptyState
            title="No auctions are running right now."
            body="This page updates by itself when a donor starts one."
          />
        )}
        <ul className="grid gap-4 sm:grid-cols-2">
          {auctions.map((a) => (
            <li
              key={a.id}
              className="glass-strong lift group flex flex-col gap-3 overflow-hidden rounded-3xl p-3"
            >
              <Link
                href={`/buyer/auctions/${a.id}`}
                aria-label={`Open ${a.title}`}
                className="relative block overflow-hidden rounded-2xl"
              >
                <FoodPhoto
                  src={a.photos[0]}
                  alt={`Photo of ${a.title} taken by the donor`}
                  className="h-48 w-full transition-transform duration-500 group-hover:scale-105"
                />
                <span className="glass absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold text-forest">
                  <Clock className="h-3.5 w-3.5" aria-hidden />{" "}
                  {formatTimeLeft(a.expiresAt)}
                </span>
                {a.distanceKm !== null && (
                  <span className="glass absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-ink">
                    <MapPin className="h-3.5 w-3.5 text-flame" aria-hidden />{" "}
                    {a.distanceKm.toFixed(1)} km
                  </span>
                )}
              </Link>
              <div className="min-w-0 flex-1 space-y-1 px-1">
                <h3 className="font-display text-xl font-bold text-forest">
                  {a.title}
                </h3>
                <p className="text-sm text-ink/70">
                  {a.donorName ?? "Donor"} · {a.quantityKg} kg · {a.servings}{" "}
                  servings · {CLASSIFICATION_LABELS[a.classification]}
                </p>
              </div>
              <LivePrice
                auctionId={a.id}
                serverNowMs={serverNowMs}
                realtime={realtime}
                currency={currency}
                pricing={{
                  startMinor: a.startMinor,
                  floorMinor: a.floorMinor,
                  stepMinor: a.stepMinor,
                  intervalMinutes: a.intervalMinutes,
                  startsAtMs: a.startsAtMs,
                }}
              />
              <Link
                href={`/buyer/auctions/${a.id}`}
                className="btn-flame btn-sm"
              >
                View and buy
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section
        id="purchases"
        className="scroll-mt-20 space-y-4"
        aria-labelledby="pur-h"
      >
        <div>
          <h2 id="pur-h" className="text-2xl font-extrabold">
            My purchases
          </h2>
          <p className="text-sm text-ink/70">
            Your card is only held until the food arrives. When the volunteer
            shows you the drop-off code, enter it here to take the food and pay.
          </p>
        </div>
        {orders.length === 0 && (
          <EmptyState
            title="You haven't bought anything yet."
            href="#auctions"
            cta="See auctions"
          />
        )}
        <ul className="space-y-4">
          {orders.map((o) => {
            const run = o.deliveryId
              ? byAuctionDelivery.get(o.deliveryId)
              : undefined;
            const open =
              run && ["ASSIGNED", "PICKED_UP", "EN_ROUTE"].includes(run.status);
            return (
              <li
                key={o.orderId}
                className="glass-strong space-y-3 rounded-3xl p-3 sm:p-4"
              >
                <div className="flex gap-4">
                  <FoodPhoto
                    src={o.photos[0]}
                    alt={`Photo of ${o.title}`}
                    className="h-24 w-28 shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-forest">
                        {o.title}
                      </h3>
                      <span className="rounded-full bg-peach px-2.5 py-0.5 text-sm font-bold text-[#9a3412]">
                        {formatMoney(o.amountMinor, o.currency)}
                      </span>
                      {run && <DeliveryStatus status={run.status} />}
                    </div>
                    <p className="text-sm text-ink/70">
                      {orderLine(o.status, !!run)}
                    </p>
                  </div>
                </div>
                {run && canTrackStatus(run.status) && (
                  <Link href={`/track/${run.id}`} className="btn-glass btn-sm">
                    Track live on map
                  </Link>
                )}
                {open && run && (
                  <OtpForm
                    deliveryId={run.id}
                    action={confirmDropoff}
                    label="Drop-off code (from the volunteer)"
                    submitLabel="Confirm delivery and pay"
                    disabledReason={
                      run.status !== "PICKED_UP"
                        ? "Waiting for the volunteer to collect the food."
                        : !run.photoKey
                          ? "Waiting for the volunteer's handoff photo."
                          : undefined
                    }
                  />
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <QuickLinks
        items={[
          {
            href: "/support",
            label: "Help",
            hint: "Report a problem with a purchase",
          },
        ]}
      />
    </main>
  );
}

function orderLine(status: string, hasDelivery: boolean): string {
  switch (status) {
    case "AUTHORIZED":
      return hasDelivery
        ? "Card on hold. A volunteer is bringing your food."
        : "Card on hold. Waiting for a volunteer to pick the food up.";
    case "CAPTURE_REQUESTED":
    case "CAPTURED":
      return "Delivered and paid. Thank you.";
    case "VOID_REQUESTED":
    case "CANCELLED":
      return "This purchase didn't go ahead. The hold on your card is released and you weren't charged.";
    default:
      return status;
  }
}
