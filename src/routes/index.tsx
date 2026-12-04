import { useLanguage, LanguageSelect } from '../components/language-context';
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowRight, Check, FlaskConical, Leaf, MapPin, Package, Search, ShoppingBasket, Sprout, Tractor, Truck, Users, Wheat } from "lucide-react";
import { useMarket } from "../components/market-context";
import { Button } from "../components/ui/button";
import { ApprovalButtons, CropCard, GroupFields, PostCrop, Status, Thread, field, money, type UpdateFn } from "../components/market-ui";
import { VoiceAssistant } from "../components/voice-assistant";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { availableQty, ownsListing, ownsOffer, people, personName, proposeFare, requestPurchase, requestSample, respondFare, respondPurchase, respondSample, useOwnDriver, validMembers, type Listing, type Member, type Offer, type Person, type Role } from "../lib/market";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { listing?: string } => typeof search["listing"] === "string" ? { listing: search["listing"] } : {},
  head: () => ({ meta: [
    { title: "Biponi — Fair farm prices, zero middlemen" },
    { name: "description", content: "Buy and sell harvests directly with Biponi. Explore group trades, partial orders, crop samples and farmer-approved offers." },
    { property: "og:title", content: "Biponi — Fair farm prices, zero middlemen" },
    { property: "og:description", content: "A direct farm marketplace for farmers, buyers and drivers. Fair prices, group trades and fresh harvests." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

const roleInfo = { farmer: { label: "Farmer", icon: Tractor, id: "F001" }, buyer: { label: "Buyer", icon: ShoppingBasket, id: "B001" }, driver: { label: "Driver", icon: Truck, id: "D001" } };
function Index() {
  const { t, language } = useLanguage();
  const { role, setRole, identity, setIdentity, listings, setListings } = useMarket();
  const me = people.find((p) => p.id === identity);
  const update: UpdateFn = (id, fn) => setListings((ls) => ls.map((l) => l.id === id ? fn(l) : l));
  if (!me) return null;
  const Icon = roleInfo[role].icon;
  return <div className="min-h-screen bg-background">
    <header className="sticky top-0 z-20 border-b bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a href="/" className="flex items-center gap-2.5 text-primary" aria-label={t("Biponi home")}><span className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground"><Sprout className="size-6" /></span><span className="font-display text-3xl font-bold">{t("Biponi")}<span className="ml-1 text-accent-foreground">{t(".")}</span></span></a>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {role !== "driver" && <Button variant="outline" asChild><Link to="/crop-map"><MapPin />{t("ফসল মানচিত্র")}</Link></Button>}
          <LanguageSelect /><span className="hidden rounded bg-muted px-2 py-1 text-xs text-muted-foreground sm:inline">{t("Demo workspace")}</span>
          <label className="flex items-center gap-2 rounded-md border bg-background px-2.5 py-2 text-sm"><Icon className="size-4 text-primary" /><select aria-label={t("Choose your role")} value={role} onChange={(e) => { const value = e.target.value as Role; setRole(value); setIdentity(roleInfo[value].id); }} className="min-w-0 bg-transparent font-medium outline-none">{Object.entries(roleInfo).map(([value, info]) => <option key={value} value={value}>{t(info.label)}</option>)}</select></label>
          <select aria-label={t("Choose demo account")} value={identity} onChange={(e) => setIdentity(e.target.value)} className="max-w-52 rounded-md border bg-background px-2.5 py-2 text-xs outline-none">{people.filter((p) => p.role === role).map((p) => <option key={p.id} value={p.id}>{p.id}{t("· ")}{t(p.name)}</option>)}</select>
        </div>
      </div>
    </header>
    <section className="border-b bg-secondary/40">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-7 sm:px-6 sm:py-9">
        <div><p className="mb-2 flex items-center gap-2 text-xs font-medium uppercase text-primary"><Leaf className="size-4" />{t(role === "buyer" ? "Fresh from Bangladesh’s farms" : role === "farmer" ? "Your farm, your price" : "Harvests on the move")}</p><h1 className="font-display text-3xl font-bold sm:text-4xl">{t("Fair farm prices, zero middlemen")}</h1><p className="mt-3 text-sm text-muted-foreground">{t(me.name)} <span className="mx-1">{t("/")}</span> {me.id} <span className="mx-1">{t("/")}</span> {t(me.location)}</p></div>
        {role !== "driver" ? <Button variant="secondary" className="hidden sm:inline-flex" asChild><Link to="/crop-map"><MapPin />{t("ফসল মানচিত্র")}<ArrowRight /></Link></Button> : <Tractor aria-hidden="true" className="hidden size-24 shrink-0 text-primary/30 md:block" strokeWidth={1} />}
      </div>
    </section>
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {role === "buyer" && <BuyerView key={me.id} listings={listings} me={me} update={update} />}
      {role === "farmer" && <FarmerView key={me.id} listings={listings} me={me} update={update} add={(l) => setListings((ls) => [l, ...ls])} />}
      {role === "driver" && <DriverView key={me.id} listings={listings} me={me} update={update} />}
    </main>
    <footer className="mt-8 border-t"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:px-6"><span className="flex items-center gap-2"><Sprout className="size-4 text-primary" />{t("Biponi · Fair farm prices, zero middlemen")}</span><span>{t("Demo data · Changes reset on refresh · Delivery location is simulated")}</span></div></footer>
    <VoiceAssistant key={role} role={role} />
  </div>;
}

function BuyerView({ listings, me, update }: { listings: Listing[]; me: Person; update: UpdateFn }) {
  const { t, language } = useLanguage();
  const { listing: selectedListing } = Route.useSearch();
  const [tab, setTab] = useState("market");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All harvests");
  const [visible, setVisible] = useState(24);
  const orders = listings.flatMap((l) => l.offers.filter((o) => ownsOffer(o, me.id)).map((o) => ({ l, o })));
  const samples = listings.flatMap((l) => l.samples.filter((s) => s.buyerId === me.id).map((s) => ({ l, s })));
  const shown = listings.filter((l) => (!selectedListing || l.id === selectedListing) && (category === "All harvests" || (category === "Group lots" ? l.members.length > 0 : l.category === category)) && `${l.crop} ${l.location} ${personName(l.farmerId)} ${t(l.crop)} ${t(l.location)} ${t(personName(l.farmerId))}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="space-y-6">
    {selectedListing && <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"><span className="text-sm text-primary">{t("ফসল মানচিত্র থেকে নির্বাচিত পোস্ট")}</span><Button variant="outline" size="sm" asChild><Link to="/" search={{}}>{t("সব পোস্ট দেখুন")}</Link></Button></div>}
    <div className="grid grid-cols-3 gap-3 border-b pb-5">{[{ icon: Sprout, value: listings.length, label: "Fresh listings" }, { icon: Users, value: listings.filter((l) => l.members.length > 0).length, label: "Group harvests" }, { icon: Package, value: orders.length, label: "Your orders" }].map(({ icon: Icon, value, label }) => <div key={label} className="flex items-center gap-3"><Icon className="hidden size-7 text-primary sm:block" /><div><p className="text-xl font-semibold">{t(value)}</p><p className="text-xs text-muted-foreground">{t(label)}</p></div></div>)}</div>
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex gap-2"><Button variant={tab === "market" ? "default" : "outline"} onClick={() => setTab("market")}><ShoppingBasket />{t("Marketplace")}</Button><Button variant={tab === "orders" ? "default" : "outline"} onClick={() => setTab("orders")}><Package />{t("My requests (")}{t(orders.length + samples.length)}{t(")")}</Button></div>{tab === "market" && <label className="relative w-full sm:w-72"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><input aria-label={t("Search crops or districts")} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search crops or districts…")} className={`${field} pl-9`} /></label>}</div>
    {tab === "market" ? <><div className="flex flex-wrap gap-2">{["All harvests", "Vegetable", "Fruit", "Grain", "Group lots"].map((c) => <Button key={c} size="sm" variant={category === c ? "secondary" : "ghost"} onClick={() => setCategory(c)}>{c === "Group lots" && <Users />}{c === "Grain" && <Wheat />}{t(c)}</Button>)}</div><div className="flex items-end justify-between gap-2"><h2 className="font-display text-2xl font-semibold">{t(category === "Group lots" ? "Bigger harvests, together" : "From the fields")}</h2><span className="text-xs text-muted-foreground">{t(shown.length)}{t("listings")}</span></div><div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{shown.slice(0, visible).map((l) => <CropCard key={l.id} listing={l}><PurchaseForm listing={l} me={me} update={update} /><Thread listing={l} me={me} update={update} /></CropCard>)}</div>{shown.length > visible && <div className="flex justify-center border-t pt-4"><Button variant="outline" onClick={() => setVisible(v => v + 24)}>{t("Load more posts")} ({t(visible)} / {t(shown.length)})</Button></div>}{shown.length === 0 && <p className="py-12 text-center text-muted-foreground">{t("No harvests match your search.")}</p>}</> : <div className="space-y-5">
      <h2 className="font-display text-2xl font-semibold">{t("Orders & sample requests")}</h2>
      {orders.length === 0 && samples.length === 0 && <p className="py-8 text-muted-foreground">{t("No requests yet.")}</p>}
      {orders.map(({ l, o }) => <article key={o.id} className="rounded-lg border bg-card p-4"><OrderHeader listing={l} offer={o} /><div className="mt-3"><DeliveryStatus listing={l} offer={o} me={me} update={update} /></div></article>)}
      {samples.map(({ l, s }) => <article key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4"><div><p className="flex items-center gap-2 font-semibold"><FlaskConical className="size-4 text-primary" />{t(l.crop)}{t("· Sample request")}</p><p className="mt-1 text-sm text-muted-foreground">{t(s.qty)} {t(l.unit)}{t("· ")}{t(personName(l.farmerId))}</p><p className="mt-1 text-sm">{t(s.note)}</p></div><Status good={s.status === "approved"}>{t(s.status === "pending" ? "Awaiting farmer approval" : s.status === "approved" ? "Sample approved" : "Sample declined")}</Status></article>)}
    </div>}
  </div>;
}

function PurchaseForm({ listing: l, me, update }: { listing: Listing; me: Person; update: UpdateFn }) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<"buy" | "group" | "sample" | null>(null);
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState(String(l.price));
  const [note, setNote] = useState("");
  const [members, setMembers] = useState<Member[]>([{ id: me.id, qty: 0 }]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const remaining = availableQty(l);

  function openMode(nextMode: "buy" | "group" | "sample") {
    setError("");
    setNotice("");
    setMode(nextMode);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const amount =
      mode === "group"
        ? members.reduce((sum, member) => sum + member.qty, 0)
        : Number(qty);

    if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) {
      setError(`Enter a quantity between 0 and ${remaining} ${l.unit}.`);
      return;
    }

    if (mode === "group" && !validMembers(members, "buyer", me.id, amount)) {
      setError("Choose two or three buyers and enter their shares.");
      return;
    }

    if (mode !== "sample" && (!Number.isFinite(Number(price)) || Number(price) <= 0)) {
      setError("Enter a positive offer price.");
      return;
    }

    update(l.id, (listing) =>
      mode === "sample"
        ? requestSample(listing, me.id, amount, note)
        : requestPurchase(
            listing,
            me.id,
            amount,
            Number(price),
            mode === "group" ? members : [],
          ),
    );

    setNotice(
      mode === "sample"
        ? "Sample requested · Awaiting farmer approval"
        : "Offer sent · Awaiting farmer approval",
    );
    setMode(null);
    setQty("");
    setNote("");
  }

  const offerFields = (
    <>
      <label className="block text-sm font-medium">
        {t("Quantity to buy")} ({t(l.unit)})
        <input
          required
          type="number"
          min="0.01"
          max={remaining}
          step="any"
          aria-label={t(`Quantity to buy for ${l.crop}`)}
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          className={`${field} mt-1`}
          placeholder={t("e.g. 20")}
        />
      </label>

      <label className="block text-sm font-medium">
        {t("Your offer (৳/")}{t(l.unit)}{t(")")}
        <input
          required
          type="number"
          min="0.01"
          step="any"
          aria-label={t(`Offer price for ${l.crop}`)}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className={`${field} mt-1`}
        />
      </label>

      <div className="flex items-center justify-between rounded-md bg-muted px-3 py-3 text-sm">
        <span>{t("Total offer")}</span>
        <strong>{t(money(Number(qty) * Number(price)))}</strong>
      </div>
    </>
  );

  return (
    <div className="space-y-2">
      <Button
        className="w-full"
        disabled={remaining <= 0}
        onClick={() => openMode("buy")}
      >
        <ShoppingBasket />
        {t(remaining <= 0 ? "Sold out" : "Make an offer")}
        <ArrowRight className="ml-auto" />
      </Button>

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={remaining <= 0}
          onClick={() => openMode("group")}
        >
          <Users />
          {t("Group buy")}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={remaining <= 0}
          onClick={() => openMode("sample")}
        >
          <FlaskConical />
          {t("Ask for sample")}
        </Button>
      </div>

      <Dialog
        open={mode === "buy"}
        onOpenChange={(open) => {
          if (!open) {
            setMode(null);
            setError("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("Your purchase offer")}</DialogTitle>
            <DialogDescription>
              {t("Enter the quantity and price you would like to offer the farmer.")}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-4">
            {offerFields}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {t(error)}
              </p>
            )}
            <Button type="submit" className="w-full">
              {t("Send offer to farmer")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {(mode === "group" || mode === "sample") && (
        <form onSubmit={submit} className="space-y-3 rounded-lg border p-3">
          <p className="text-sm font-semibold">
            {t(mode === "group" ? "Buy together" : "Request a crop sample")}
          </p>

          {mode === "group" ? (
            <GroupFields
              role="buyer"
              me={me}
              members={members}
              setMembers={setMembers}
              unit={l.unit}
            />
          ) : (
            <>
              <label className="block text-xs font-medium">
                {t("Sample quantity")} ({t(l.unit)})
                <input
                  required
                  type="number"
                  min="0.01"
                  max={remaining}
                  step="any"
                  aria-label={t(`Sample quantity for ${l.crop}`)}
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className={`${field} mt-1`}
                  placeholder={t("e.g. 1")}
                />
              </label>
              <label className="block text-xs font-medium">
                {t("Note to farmer")}
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t("Quality, size or variety to check…")}
                  className={`${field} mt-1`}
                  rows={2}
                />
              </label>
            </>
          )}

          {mode === "group" && (
            <>
              <label className="block text-xs font-medium">
                {t("Your offer (৳/")}{t(l.unit)}{t(")")}
                <input
                  required
                  type="number"
                  min="0.01"
                  step="any"
                  aria-label={t(`Offer price for ${l.crop}`)}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className={`${field} mt-1`}
                />
              </label>
              <p className="flex justify-between text-sm">
                <span>{t("Total offer")}</span>
                <strong>
                  {t(
                    money(
                      members.reduce((sum, member) => sum + member.qty, 0) *
                        Number(price),
                    ),
                  )}
                </strong>
              </p>
            </>
          )}

          {error && (
            <p role="alert" className="text-xs text-destructive">
              {t(error)}
            </p>
          )}
          <Button type="submit" className="w-full" size="sm">
            {t(mode === "sample" ? "Send sample request" : "Send offer to farmer")}
          </Button>
        </form>
      )}

      {notice && (
        <p role="status" className="text-xs font-medium text-primary">
          {t(notice)}
        </p>
      )}
    </div>
  );
}

function OrderHeader({ listing: l, offer: o }: { listing: Listing; offer: Offer }) {
  const { t, language } = useLanguage();
  return <><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><img src={l.image} alt={t(l.crop)} className="size-14 shrink-0 rounded object-cover" /><div className="min-w-0"><h3 className="font-display text-lg font-semibold">{t(l.crop)}</h3><p className="text-sm text-muted-foreground">{t(o.qty.toLocaleString())} {t(l.unit)}{t("× ")}{t(money(o.price))}{t("· ")}{t(money(o.qty * o.price))}</p><p className="mt-1 text-xs text-muted-foreground">{t(personName(o.buyerId))}{t("· ")}{o.buyerId}</p></div></div><Status good={o.status === "accepted"}>{t(o.status === "pending" ? "Awaiting farmer approval" : o.status === "accepted" ? "Deal confirmed" : "Offer declined")}</Status></div>{o.members.length > 0 && <div className="mt-3 flex flex-wrap gap-2 text-xs"><Users className="size-4 text-primary" />{o.members.map((m) => <span key={m.id}>{m.id}{t("· ")}{t(personName(m.id))}{t(": ")}<b>{t(m.qty)} {t(l.unit)}</b></span>)}</div>}</>;
}

function DeliveryStatus({ listing: l, offer: o, me, update }: { listing: Listing; offer: Offer; me: Person; update: UpdateFn }) {
  const { t, language } = useLanguage();
  const d = o.delivery;
  if (!d) return null;
  const buyer = ownsOffer(o, me.id);
  return <div className="space-y-3 border-t pt-3 text-sm">
    <p className="flex items-center gap-2 font-medium"><Truck className="size-4 text-primary" />{t(d.transport === "open" ? "Delivery · Waiting for an approved driver" : d.transport === "own" ? "Occupied by buyer’s own driver" : `Driver confirmed · ${personName(d.driverId ?? "")}`)}</p>
    {d.transport === "open" && buyer && <Button variant="outline" size="sm" onClick={() => update(l.id, (x) => useOwnDriver(x, o.id, me.id))}><Truck />{t("I already have a driver")}</Button>}
    {d.transport === "open" && d.fares.map((f) => <div key={f.id} className="space-y-2 border-l-2 border-accent pl-3"><p className="font-medium">{t(personName(f.driverId))}{t("· ")}{t(money(f.price))}</p><p className="text-xs text-muted-foreground">{t(f.status === "pending" ? "Fare proposed · Awaiting buyer approval" : "Fare declined")}</p>{f.status === "pending" && buyer && <ApprovalButtons acceptText="Confirm driver & fare" onAccept={() => update(l.id, (x) => respondFare(x, o.id, f.id, me.id, true))} onReject={() => update(l.id, (x) => respondFare(x, o.id, f.id, me.id, false))} />}</div>)}
    {d.transport !== "open" && <><p className="text-xs text-muted-foreground">{t(d.fare ? `Approved fare: ${money(d.fare)} · ` : "")}{t(d.progress >= 100 ? "Delivered" : `Simulated location: ${d.progress}% of the way from ${l.location}`)}</p><progress aria-label={t("Simulated delivery progress")} value={d.progress} max={100} className="h-2 w-full overflow-hidden rounded-full" />{d.driverId === me.id && d.progress < 100 && <Button size="sm" variant="outline" onClick={() => update(l.id, (x) => ({ ...x, offers: x.offers.map((offer) => offer.id === o.id && offer.delivery ? { ...offer, delivery: { ...offer.delivery, progress: Math.min(100, offer.delivery.progress + 25) } } : offer) }))}><MapPin />{t("Update location (simulate)")}</Button>}</>}
  </div>;
}

function FarmerView({ listings, me, update, add }: { listings: Listing[]; me: Person; update: UpdateFn; add: (l: Listing) => void }) {
  const { t, language } = useLanguage();
  const [tab, setTab] = useState("listings");
  const mine = listings.filter((l) => ownsListing(l, me.id));
  const offers = mine.flatMap((l) => l.offers.map((o) => ({ l, o })));
  const samples = mine.flatMap((l) => l.samples.map((s) => ({ l, s })));
  const pending = offers.filter(({ o }) => o.status === "pending").length + samples.filter(({ s }) => s.status === "pending").length;
  return <div className="grid gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
    <aside className="lg:border-r lg:pr-6"><PostCrop me={me} add={add} /></aside>
    <div className="min-w-0 space-y-5"><div className="flex flex-wrap gap-2"><Button variant={tab === "listings" ? "default" : "outline"} onClick={() => setTab("listings")}><Sprout />{t("My harvests (")}{t(mine.length)}{t(")")}</Button><Button variant={tab === "requests" ? "default" : "outline"} onClick={() => setTab("requests")}><Package />{t("Incoming requests (")}{pending}{t(")")}</Button></div>
      {tab === "listings" ? <><h2 className="font-display text-2xl font-semibold">{t("Your fields, on the market")}</h2><div className="grid items-start gap-5 sm:grid-cols-2 xl:grid-cols-3">{mine.map((l) => <CropCard key={l.id} listing={l}>{l.offers.some((o) => o.status === "pending") && <Button className="w-full" variant="secondary" onClick={() => setTab("requests")}><Package />{t("Review purchase offers")}</Button>}<Thread listing={l} me={me} update={update} /></CropCard>)}</div>{mine.length === 0 && <p className="text-muted-foreground">{t("Your harvests will appear here.")}</p>}</> : <><h2 className="font-display text-2xl font-semibold">{t("Offers & sample requests")}</h2>{offers.length === 0 && samples.length === 0 && <p className="py-6 text-muted-foreground">{t("No incoming requests yet.")}</p>}{offers.map(({ l, o }) => <article key={o.id} className="space-y-3 rounded-lg border bg-card p-4"><OrderHeader listing={l} offer={o} />{o.status === "pending" && <><p className="text-xs text-muted-foreground">{t("Available: ")}{t(availableQty(l))} {t(l.unit)}</p>{o.qty > availableQty(l) && <p className="text-xs text-destructive">{t("Not enough unreserved stock for this offer.")}</p>}<ApprovalButtons disabled={o.qty > availableQty(l)} acceptText="Accept & confirm deal" onAccept={() => update(l.id, (x) => respondPurchase(x, o.id, me.id, true))} onReject={() => update(l.id, (x) => respondPurchase(x, o.id, me.id, false))} /></>}<DeliveryStatus listing={l} offer={o} me={me} update={update} /></article>)}{samples.map(({ l, s }) => <article key={s.id} className="space-y-3 rounded-lg border bg-card p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-semibold"><FlaskConical className="size-4 text-primary" />{t(l.crop)}{t("· Sample")}</h3><Status good={s.status === "approved"}>{t(s.status === "pending" ? "Awaiting your approval" : s.status === "approved" ? "Sample approved" : "Sample declined")}</Status></div><p className="text-sm">{t(personName(s.buyerId))}{t("(")}{s.buyerId}{t(") · ")}{t(s.qty)} {t(l.unit)}</p><p className="text-sm text-muted-foreground">{t(s.note)}</p>{s.status === "pending" && <ApprovalButtons acceptText="Approve sample" onAccept={() => update(l.id, (x) => respondSample(x, s.id, me.id, true))} onReject={() => update(l.id, (x) => respondSample(x, s.id, me.id, false))} />}</article>)}</>}
    </div>
  </div>;
}

function DriverView({ listings, me, update }: { listings: Listing[]; me: Person; update: UpdateFn }) {
  const { t, language } = useLanguage();
  const [tab, setTab] = useState("all");
  const [fares, setFares] = useState<Record<string, string>>({});
  const [visible, setVisible] = useState(24);
  const jobs = listings.flatMap((l) => l.offers.filter((o) => o.status === "accepted" && o.delivery).map((o) => ({ l, o })));
  const shown = jobs.filter(({ o }) => tab === "all" || o.delivery?.driverId === me.id || o.delivery?.fares.some((f) => f.driverId === me.id));
  return <div className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-2xl font-semibold">{t("Harvest delivery board")}</h2><div className="flex gap-2"><Button variant={tab === "all" ? "default" : "outline"} onClick={() => setTab("all")}><Truck />{t("All deliveries")}</Button><Button variant={tab === "mine" ? "default" : "outline"} onClick={() => setTab("mine")}><Check />{t("My proposals")}</Button></div></div>
    <div className="grid items-start gap-5 md:grid-cols-2 lg:grid-cols-3">{shown.map(({ l, o }) => {
      const d = o.delivery; if (!d) return null;
      const mine = d.fares.find((f) => f.driverId === me.id && f.status === "pending");
      return <article key={o.id} className="space-y-4 rounded-lg border bg-card p-4"><div className="flex justify-between gap-2"><h3 className="font-display text-xl font-semibold">{t(l.crop)}</h3><Status good={d.transport === "open"}>{t(d.transport === "open" ? "Available" : "Occupied")}</Status></div><img src={l.image} alt={t(l.crop)} className="aspect-[16/7] w-full rounded object-cover" /><div className="space-y-1 text-sm"><p className="flex items-center gap-2"><Package className="size-4 text-primary" />{t(o.qty)} {t(l.unit)}</p><p className="flex items-center gap-2"><MapPin className="size-4 text-primary" />{t(l.location)}{t("→ ")}{t(people.find((p) => p.id === o.buyerId)?.location)}</p><p className="text-xs text-muted-foreground">{t("Buyer: ")}{t(personName(o.buyerId))}{t("· ")}{o.buyerId}</p></div>
        {d.transport === "open" && (mine ? <p role="status" className="rounded bg-accent p-3 text-xs text-accent-foreground">{t("Your fare: ")}{t(money(mine.price))}{t("· Awaiting buyer approval")}</p> : <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); update(l.id, (x) => proposeFare(x, o.id, me.id, Number(fares[o.id]))); }}><label className="block text-xs font-medium">{t("Your delivery fare (৳)")}<input required type="number" min="0.01" step="any" aria-label={t(`Delivery fare for ${l.crop}`)} value={fares[o.id] ?? ""} onChange={(e) => setFares((f) => ({ ...f, [o.id]: e.target.value }))} className={`${field} mt-1`} placeholder={t("e.g. 2500")} /></label><Button type="submit" className="w-full"><Truck />{t("Send fare to buyer")}</Button></form>)}
        {d.transport !== "open" && <DeliveryStatus listing={l} offer={o} me={me} update={update} />}
      </article>;
    })}</div>{shown.length > visible && <div className="flex justify-center border-t pt-4"><Button variant="outline" onClick={() => setVisible(v => v + 24)}>{t("Load more posts")} ({t(visible)} / {t(shown.length)})</Button></div>}{shown.length === 0 && <p className="py-12 text-center text-muted-foreground">{t(tab === "mine" ? "No delivery proposals yet." : "No confirmed purchases awaiting delivery.")}</p>}
  </div>;
}
