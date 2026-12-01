import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PhoneIncoming } from "lucide-react";
import { toast } from "sonner";
import { BackButton } from "@/components/BackButton";
import { Logo } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { formatSum, getMedicine, PHARMACIES, type Offer } from "@/lib/data";
import {
  countNew,
  formatRequestTime,
  preferredTimeLabel,
  REQUEST_STATUSES,
  REQUEST_TYPE_LABEL,
  requestSubject,
  setRequestStatus,
  sortRequests,
  type RequestStatus,
} from "@/lib/requests";
import { seo } from "@/lib/seo";
import { useStore, type OrderStatus } from "@/lib/store";

export const Route = createFileRoute("/admin")({
  head: () => seo("Admin panel", "Manage orders, pharmacy stock and the drone fleet."),
  component: Admin,
});

const inputCls =
  "h-12 w-full rounded-xl border-2 border-input bg-card px-3 text-lg outline-none focus:border-primary";

function Admin() {
  const { admin, set } = useStore();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  if (!admin)
    return (
      <div className="flex min-h-screen flex-col px-4">
        <div className="sticky top-0 z-10 -mx-4 bg-background px-4 py-3">
          <BackButton />
        </div>
        <div className="flex flex-1 items-center justify-center pb-10">
          <form
            className="card-soft grid w-full max-w-sm gap-4 p-6"
            onSubmit={(e) => {
              e.preventDefault();
              if (u === "admin" && p === "admin") set(() => ({ admin: true }));
              else toast.error("Wrong login. Demo: admin / admin");
            }}
          >
            <Logo size="text-3xl" />
            <h1 className="text-2xl font-bold">Admin login</h1>
            <input
              className={inputCls}
              aria-label="Username"
              placeholder="Username"
              value={u}
              onChange={(e) => setU(e.target.value)}
            />
            <input
              className={inputCls}
              aria-label="Password"
              type="password"
              placeholder="Password"
              value={p}
              onChange={(e) => setP(e.target.value)}
            />
            <Button size="lg" type="submit">
              Sign in
            </Button>
            <p className="text-muted-foreground">Demo: admin / admin</p>
          </form>
        </div>
      </div>
    );
  return <Panel />;
}

function Panel() {
  const { orders, offers, drones, requests, set } = useStore();
  const [tab, setTab] = useState<"orders" | "requests" | "stock" | "drones">("orders");
  const newCount = countNew(requests);
  const [ph, setPh] = useState(PHARMACIES[0]!.id);
  return (
    <div className="mx-auto max-w-6xl px-4 pb-6">
      <div className="sticky top-0 z-10 -mx-4 bg-background px-4 py-3">
        <BackButton />
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="text-xl font-bold">Admin</span>
        </div>
        <Button variant="outline" onClick={() => set(() => ({ admin: false }))}>
          Log out
        </Button>
      </div>
      <div className="my-6 grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1 sm:inline-grid sm:grid-cols-4">
        {(["orders", "requests", "stock", "drones"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            aria-pressed={tab === t}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-lg font-bold capitalize ${tab === t ? "bg-card text-primary shadow" : ""}`}
          >
            {t}
            {t === "requests" && newCount > 0 && (
              <span
                aria-hidden
                className="grid min-w-7 place-items-center rounded-full bg-destructive px-2 text-base text-destructive-foreground"
              >
                {newCount}
              </span>
            )}
            {t === "requests" && newCount > 0 && <span className="sr-only">, {newCount} new</span>}
          </button>
        ))}
      </div>
      {tab === "requests" &&
        (requests.length === 0 ? (
          <p className="text-lg">No requests yet.</p>
        ) : (
          <ul className="space-y-3" aria-label="Requests">
            {sortRequests(requests).map((r) => (
              <li
                key={r.id}
                className={`card-soft flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between ${r.type === "urgent" && r.status === "New" ? "border-2 border-destructive" : ""}`}
              >
                <div className="min-w-0 flex-1 space-y-1 text-lg">
                  <p className="flex flex-wrap items-center gap-2">
                    {r.type === "urgent" ? (
                      <span className="rounded-md bg-destructive px-2 py-0.5 text-base font-extrabold tracking-wide text-destructive-foreground">
                        URGENT
                      </span>
                    ) : (
                      <PhoneIncoming className="h-5 w-5 text-primary" aria-hidden />
                    )}
                    <span className="font-bold">{REQUEST_TYPE_LABEL[r.type]}</span>
                  </p>
                  <p className="text-muted-foreground">{formatRequestTime(r.createdAt)}</p>
                  <p>
                    <b>{r.name}</b> · {r.phone}
                  </p>
                  {r.type === "urgent" ? (
                    <>
                      <p>
                        <span className="text-muted-foreground">Medicine:</span> {requestSubject(r)}
                      </p>
                      <p>
                        <span className="text-muted-foreground">Address:</span> {r.address}
                      </p>
                      {r.note && (
                        <p>
                          <span className="text-muted-foreground">Note:</span> {r.note}
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <p>
                        <span className="text-muted-foreground">Question:</span> {requestSubject(r)}
                      </p>
                      <p>
                        <span className="text-muted-foreground">Call:</span>{" "}
                        {preferredTimeLabel(r.preferredTime)}
                      </p>
                      {r.orderId && (
                        <p>
                          <span className="text-muted-foreground">Order:</span> {r.orderId}
                        </p>
                      )}
                    </>
                  )}
                </div>
                <label className="grid gap-1 text-base font-semibold sm:w-48">
                  Status
                  <select
                    value={r.status}
                    onChange={(e) =>
                      set((s) => ({
                        requests: setRequestStatus(
                          s.requests,
                          r.id,
                          e.target.value as RequestStatus,
                        ),
                      }))
                    }
                    className="h-12 rounded-xl border-2 border-input bg-card px-3 text-lg"
                  >
                    {REQUEST_STATUSES.map((st) => (
                      <option key={st}>{st}</option>
                    ))}
                  </select>
                </label>
              </li>
            ))}
          </ul>
        ))}
      {tab === "orders" &&
        (orders.length === 0 ? (
          <p className="text-lg">No orders yet.</p>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => (
              <div
                key={o.id}
                className="card-soft flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="text-lg font-bold">
                    {o.id} · {formatSum(o.total)} · {o.method}
                  </p>
                  <p className="text-muted-foreground">
                    {o.items.map((i) => getMedicine(i.medicineId)?.name).join(", ")} → {o.address}
                  </p>
                </div>
                <select
                  value={o.status}
                  onChange={(e) =>
                    set((s) => ({
                      orders: s.orders.map((x) =>
                        x.id === o.id ? { ...x, status: e.target.value as OrderStatus } : x,
                      ),
                    }))
                  }
                  className="h-12 rounded-xl border-2 border-input bg-card px-3 text-lg"
                >
                  {["Packaged", "On the way", "Delivered"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        ))}
      {tab === "stock" && (
        <div>
          <select
            value={ph}
            onChange={(e) => setPh(e.target.value)}
            className="mb-4 h-12 rounded-xl border-2 border-input bg-card px-3 text-lg"
          >
            {PHARMACIES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <div className="card-soft divide-y">
            {offers
              .filter((o) => o.pharmacyId === ph)
              .map((o) => {
                const upd = (patch: Partial<Offer>) =>
                  set((st) => ({
                    offers: st.offers.map((x) =>
                      x.pharmacyId === o.pharmacyId && x.medicineId === o.medicineId
                        ? { ...x, ...patch }
                        : x,
                    ),
                  }));
                const fields: {
                  label: string;
                  key: "country" | "manufacturer" | "made" | "expiry";
                }[] = [
                  { label: "Country", key: "country" },
                  { label: "Manufacturer", key: "manufacturer" },
                  { label: "Made", key: "made" },
                  { label: "Expiry", key: "expiry" },
                ];
                return (
                  <div key={o.medicineId} className="grid gap-3 p-3 text-lg">
                    {/* On phones the name gets its own row so the price and stock inputs fit. */}
                    <div className="grid grid-cols-2 items-center gap-3 sm:grid-cols-[1fr_130px_90px]">
                      <span className="col-span-2 font-semibold sm:col-span-1">
                        {getMedicine(o.medicineId)?.name}
                      </span>
                      <input
                        type="number"
                        aria-label="Price"
                        className={inputCls}
                        value={o.price}
                        onChange={(e) => upd({ price: Number(e.target.value) })}
                      />
                      <input
                        type="number"
                        aria-label="Quantity"
                        className={inputCls}
                        value={o.qty}
                        onChange={(e) => upd({ qty: Number(e.target.value) })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                      {fields.map((f) => (
                        <input
                          key={f.key}
                          aria-label={f.label}
                          placeholder={f.label}
                          className={inputCls}
                          value={o[f.key]}
                          onChange={(e) => upd({ [f.key]: e.target.value })}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
      {tab === "drones" && (
        <div className="grid gap-4 md:grid-cols-3">
          {drones.map((d) => (
            <div key={d.id} className="card-soft p-5 text-lg">
              <p className="text-2xl font-bold">🚁 {d.id}</p>
              <p className="mt-2">
                Battery: <b>{d.battery}%</b>
              </p>
              <div className="mt-1 h-3 rounded-full bg-secondary">
                <div
                  className={`h-3 rounded-full ${d.battery < 25 ? "bg-destructive" : "bg-primary"}`}
                  style={{ width: `${d.battery}%` }}
                />
              </div>
              <p className="mt-2">
                Status: <b>{d.status}</b>
              </p>
              <p>
                Range: <b>{d.rangeKm} km</b>
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
