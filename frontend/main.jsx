import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Ticket,
  LogOut,
  Search,
  SlidersHorizontal,
  X,
  Plus,
} from "lucide-react";
import Poster from "./Poster";
import "./style.css";
import EventCard, { money } from "./EventCard";
const local = (d) =>
  new Date(Date.parse(d) - new Date(d).getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
const brand = (
  <div className="flex items-center gap-2 text-2xl font-black tracking-tight">
    <Ticket className="-rotate-12 text-violet-600" size={32} />
    encore
  </div>
);
function Field({ label, ...props }) {
  return (
    <label>
      {label}
      <input {...props} />
    </label>
  );
}
function App() {
  const [user, setUser] = useState(() =>
    JSON.parse(sessionStorage.getItem("user"))
  );
  const [register, setRegister] = useState(false),
    [mine, setMine] = useState(false),
    [items, setItems] = useState(null),
    [filter, setFilter] = useState({}),
    [expanded, setExpanded] = useState(false);
  const [modal, setModal] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [version, refresh] = useState(0),
    [message, notify] = useState("");
  const [qty, setQty] = useState(1),
    [now, tick] = useState(Date.now());
  const dialog = useRef();
  const admin = user?.role === "admin";
  function session(data) {
    sessionStorage.setItem("user", JSON.stringify(data));
    setUser(data);
    setMine(false);
    setItems(null);
    setModal(null);
    setFilter({});
    notify("");
  }
  async function api(path, method = "GET", body) {
    const response = await fetch("/api/" + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + user?.token,
      },
      body: JSON.stringify(body),
    });
    const value = await response.json();
    if (response.status === 401 && user) session(null);
    if (!response.ok) throw Error(value.error);
    return value;
  }
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (modal) dialog.current.showModal();
  }, [modal]);
  useEffect(() => {
    if (!user) return;
    let current = true;
    const params = new URLSearchParams(filter);
    for (const k of ["from", "to"])
      if (filter[k])
        params.set(
          k,
          new Date(
            filter[k] + (k === "to" ? "T23:59:59.999" : "T00:00:00")
          ).toISOString()
        );
    const timer = setTimeout(
      () =>
        api(mine ? "bookings/me" : "events/search?" + params)
          .then((rows) => {
            if (current) setItems(rows);
          })
          .catch((e) => {
            if (current) {
              setItems([]);
              setError(e.message);
            }
          }),
      160
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [user, mine, filter, version]);
  async function run(action) {
    setError("");
    notify("");
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function open(type, event = {}) {
    setError("");
    setQty(1);
    setModal({ type, event });
  }
  function submit(ev) {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(ev.currentTarget));
    run(async () => {
      if (!user)
        return session(
          await api("auth/" + (register ? "register" : "login"), "POST", data)
        );
      const { type, event } = modal;
      const path = "events/" + event.id;
      if (type === "Book tickets")
        await api(path + "/book", "POST", { tickets: qty });
      else if (type === "Cancel booking")
        await api("bookings/" + event.id + "/cancel", "POST", {});
      else if (type === "Delete event") await api(path, "DELETE");
      else if (type === "Add seats")
        await api(path + "/add-seats", "POST", { seats: +data.seats });
      else
        await api(event.id ? path : "events", event.id ? "PUT" : "POST", {
          ...data,
          expectedSeats: event.seats,
          price: +data.price,
          seats: +data.seats,
          date: new Date(data.date).toISOString(),
        });
      notify(
        type === "Book tickets"
          ? "Booking confirmed. Your tickets are in My bookings."
          : type === "Cancel booking"
          ? "Booking cancelled."
          : "Events updated."
      );
      setModal(null);
      refresh((v) => v + 1);
    });
  }
  const warning = error && (
    <p role="alert" className="text-red-700">
      {error}
    </p>
  );
  if (!user)
    return (
      <main className="min-h-screen grid place-items-center p-5 bg-violet-50">
        <section className="grid md:grid-cols-2 max-w-4xl bg-white rounded-3xl overflow-hidden shadow-xl">
          <div className="bg-[#202055] text-white py-10 grid content-center gap-8">
            <h1 className="px-10">Your next night out starts here.</h1>
            <Poster event={{ category: "Music" }} />
          </div>
          <form className="p-8 md:p-12 grid gap-5" onSubmit={submit}>
            {brand}
            <h2>{register ? "Create your account" : "Welcome back"}</h2>
            <Field required type="email" name="email" label="Email address" />
            <Field
              required
              type="password"
              minLength={8}
              maxLength={256}
              name="password"
              label="Password"
              placeholder="At least 8 characters"
            />
            {warning}
            <button disabled={busy} className="primary">
              {register ? "Create account" : "Sign in"}
            </button>
            <button
              type="button"
              onClick={() => {
                setRegister(!register);
                setError("");
              }}
            >
              {register
                ? "Already registered? Sign in"
                : "New to Encore? Create account"}
            </button>
          </form>
        </section>
      </main>
    );
  const { type, event: e } = modal || {};
  const search = (key, label, type = "text") => (
    <Field
      key={key}
      label={label}
      type={type}
      min={type === "number" ? 0 : undefined}
      step={type === "number" ? ".01" : undefined}
      value={filter[key] || ""}
      onChange={(ev) => setFilter({ ...filter, [key]: ev.target.value })}
    />
  );
  return (
    <>
      <header className="bg-white border-b border-gray-200">
        <div className="wrap flex flex-wrap items-center gap-5 py-4">
          {brand}
          <nav className="flex order-last sm:order-none gap-2">
            {["Discover", "My bookings"].map((title, i) => (
              <button
                key={i}
                className={mine === !!i ? "active" : ""}
                onClick={() => {
                  setMine(!!i);
                  setItems(null);
                  refresh((v) => v + 1);
                  setError("");
                  notify("");
                }}
              >
                {title}
              </button>
            ))}
          </nav>
          <button
            className="ml-auto"
            title={"Sign out " + user.email}
            onClick={() =>
              run(async () => {
                await api("logout", "POST");
                session(null);
              })
            }
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </header>
      <main className="wrap py-10">
        <div className="flex justify-between items-center gap-3 mb-6">
          <h1>{mine ? "My bookings" : "Upcoming events"}</h1>
          {admin && !mine && (
            <button className="primary" onClick={() => open("New event")}>
              <Plus />
              New event
            </button>
          )}
        </div>
        {!mine && (
          <>
            <div className="flex gap-3 mb-4">
              <div className="relative grow">
                <Search
                  className="absolute top-3 left-4 text-gray-500"
                  size={20}
                />
                <input
                  aria-label="Search events"
                  style={{ paddingLeft: 46 }}
                  placeholder="Search by event name"
                  value={filter.name || ""}
                  onChange={(ev) =>
                    setFilter({ ...filter, name: ev.target.value })
                  }
                />
              </div>
              <button
                className="outlineBtn"
                onClick={() => setExpanded(!expanded)}
              >
                <SlidersHorizontal size={17} />
                Filters
              </button>
            </div>
            {expanded && (
              <div className="grid sm:grid-cols-3 gap-3 mb-5">
                {search("venue", "Venue")}
                {search("category", "Category")}
                {search("from", "From", "date")}
                {search("to", "Until", "date")}
                {search("minPrice", "Min ₹", "number")}
                {search("maxPrice", "Max ₹", "number")}
              </div>
            )}
            <div className="flex flex-wrap gap-1 mb-6">
              {["All events", "Music", "Theatre", "Sports", "Conference"].map(
                (cat, i) => (
                  <button
                    key={cat}
                    className={
                      (filter.category || "") === (i ? cat : "") ? "active" : ""
                    }
                    onClick={() =>
                      setFilter({ ...filter, category: i ? cat : "" })
                    }
                  >
                    {cat}
                  </button>
                )
              )}
              {Object.values(filter).some(Boolean) && (
                <button onClick={() => setFilter({})}>Clear filters</button>
              )}
            </div>
          </>
        )}
        {!modal && warning}
        {message && (
          <p role="status" className="mb-5 text-emerald-800">
            {message}
          </p>
        )}
        {!items ? (
          "Loading…"
        ) : !items.length ? (
          <p>
            {mine
              ? "Your bookings will appear here."
              : "No upcoming events match your search."}
          </p>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => (
              <EventCard
                key={item.id}
                item={item}
                mine={mine}
                admin={admin}
                now={now}
                open={open}
              />
            ))}
          </div>
        )}
      </main>
      {modal && (
        <dialog
          ref={dialog}
          onCancel={() => setModal(null)}
          className="m-auto rounded-2xl p-6 w-[420px] backdrop:bg-black/50"
        >
          <form onSubmit={submit} className="grid gap-4">
            <div className="flex justify-between">
              <h2>{type}</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  setModal(null);
                  setError("");
                }}
              >
                <X />
              </button>
            </div>
            {["New event", "Edit event"].includes(type) ? (
              [
                "name",
                "code",
                "venue",
                "category",
                "date",
                "price",
                "seats",
              ].map((k) => (
                <Field
                  required
                  key={k}
                  name={k}
                  label={
                    {
                      date: "Local date and time",
                      price: "Ticket price (₹)",
                      seats: "Available seats",
                    }[k] || k
                  }
                  type={
                    k === "date"
                      ? "datetime-local"
                      : ["price", "seats"].includes(k)
                      ? "number"
                      : "text"
                  }
                  min="0"
                  step={k === "price" ? ".01" : undefined}
                  defaultValue={k === "date" && e.date ? local(e.date) : e[k]}
                />
              ))
            ) : (
              <strong>{e.name}</strong>
            )}
            {type === "Book tickets" && (
              <>
                <Field
                  required
                  label="Tickets"
                  type="number"
                  min="1"
                  max={e.seats}
                  value={qty || ""}
                  onChange={(ev) => setQty(+ev.target.value)}
                />
                <h2>Total {money(qty * e.price)}</h2>
              </>
            )}
            {type === "Add seats" && (
              <Field
                required
                label="Additional seats"
                type="number"
                name="seats"
                min="1"
              />
            )}
            {warning}
            <button className="primary" disabled={busy}>
              Confirm
            </button>
          </form>
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
