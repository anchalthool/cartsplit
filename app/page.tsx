"use client";

import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { money, round2 } from "@/lib/money";
import type { Friend, ItemAssignment, ReceiptData, ReceiptItem } from "@/lib/types";

const demoReceipt: ReceiptData = {
  merchant: "Walmart",
  items: [
    { id: "demo-1", name: "Roma Tomatoes", quantity: 6, totalPrice: 4.44, category: "Produce", confidence: 0.98 },
    { id: "demo-2", name: "Whole Milk", quantity: 1, totalPrice: 3.49, category: "Dairy", confidence: 0.99 },
    { id: "demo-3", name: "Paper Towels", quantity: 1, totalPrice: 11.97, category: "Household", confidence: 0.95 },
    { id: "demo-4", name: "Avocados", quantity: 4, totalPrice: 5.96, category: "Produce", confidence: 0.96 },
  ],
  subtotal: 25.86,
  tax: 1.62,
  deliveryFee: 4.99,
  serviceFee: 2,
  tip: 0,
  discount: 0,
  total: 34.47,
};

const emptyReceipt: ReceiptData = {
  merchant: "Grocery run",
  items: [],
  subtotal: 0,
  tax: 0,
  deliveryFee: 0,
  serviceFee: 0,
  tip: 0,
  discount: 0,
  total: 0,
};

type UploadImage = {
  id: string;
  file: File;
  previewUrl: string;
};

const uid = () => Math.random().toString(36).slice(2, 10);
const itemSignature = (item: ReceiptItem) =>
  `${item.name.trim().toLowerCase()}|${Number(item.quantity || 0)}|${Number(item.totalPrice || 0).toFixed(2)}`;

function Doodle({ kind, className }: { kind: "tomato" | "carrot" | "bread" | "berry"; className: string }) {
  if (kind === "tomato") {
    return (
      <svg className={`grocery-doodle ${className}`} viewBox="0 0 120 120" aria-hidden="true">
        <path d="M35 44c-18 12-18 41-4 56 14 14 46 15 61-2 16-18 13-45-6-57-14-9-37-7-51 3Z" />
        <path className="leaf" d="M58 40 48 24l13 7 9-15 2 17 18-5-13 13" />
        <path className="scribble" d="M28 70c20-8 39-7 65 1M35 86c18-5 34-4 49 0" />
      </svg>
    );
  }

  if (kind === "carrot") {
    return (
      <svg className={`grocery-doodle ${className}`} viewBox="0 0 120 120" aria-hidden="true">
        <path d="M49 39c10-6 24-4 31 5-2 25-15 50-36 68-6-25-5-53 5-73Z" />
        <path className="leaf" d="M60 35c-11-15-7-25 2-31 4 12 4 20 1 31m5 1c5-18 15-23 24-22-4 12-11 20-24 22M55 36C42 26 38 17 43 8c9 8 14 17 12 28" />
        <path className="scribble" d="m48 58 20 6M46 75l16 5M42 91l11 3" />
      </svg>
    );
  }

  if (kind === "bread") {
    return (
      <svg className={`grocery-doodle ${className}`} viewBox="0 0 120 120" aria-hidden="true">
        <path d="M27 95c-7-25-3-51 13-64 15-13 39-14 53 0 14 14 12 39 1 64-21 8-46 8-67 0Z" />
        <path className="scribble" d="M47 38c-5 9-5 17-1 25m17-29c-4 10-4 19 1 27m16-19c-4 8-4 15 0 22M33 79c18 5 40 6 57 1" />
      </svg>
    );
  }

  return (
    <svg className={`grocery-doodle ${className}`} viewBox="0 0 120 120" aria-hidden="true">
      <path d="M60 31c23 0 39 17 36 39-3 23-21 39-36 46-15-8-34-24-36-47-2-22 14-38 36-38Z" />
      <path className="leaf" d="M59 32c-7-17-1-25 9-30 2 12 0 21-9 30m3-2c11-14 22-14 30-8-8 9-18 12-30 8" />
      <path className="seed" d="m46 56 2 4m18-9 1 4m13 14 1 4M51 79l1 4m17 10 1 4m-30-28 1 4" />
    </svg>
  );
}

export default function Home() {
  const [receipt, setReceipt] = useState<ReceiptData>(emptyReceipt);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [newFriend, setNewFriend] = useState("");
  const [payerId, setPayerId] = useState("");
  const [assignments, setAssignments] = useState<Record<string, ItemAssignment>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [uploads, setUploads] = useState<UploadImage[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("cartsplit-friends");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Friend[];
        setFriends(parsed);
        if (parsed[0]) setPayerId(parsed[0].id);
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (friends.length) localStorage.setItem("cartsplit-friends", JSON.stringify(friends));
    else localStorage.removeItem("cartsplit-friends");
    if (!friends.some((friend) => friend.id === payerId)) setPayerId(friends[0]?.id || "");
  }, [friends, payerId]);

  const initAssignments = (items: ReceiptItem[]) => {
    const next: Record<string, ItemAssignment> = {};
    items.forEach((item) => {
      next[item.id] = { shared: false, sharedWith: [], quantities: {} };
    });
    setAssignments(next);
  };

  const replaceScannedReceipt = (data: ReceiptData) => {
    const oldBySignature = new Map<string, ItemAssignment>();
    receipt.items.forEach((item) => {
      const assignment = assignments[item.id];
      if (assignment) oldBySignature.set(itemSignature(item), assignment);
    });

    const nextAssignments: Record<string, ItemAssignment> = {};
    data.items.forEach((item) => {
      nextAssignments[item.id] = oldBySignature.get(itemSignature(item)) || {
        shared: false,
        sharedWith: [],
        quantities: {},
      };
    });

    setReceipt(data);
    setAssignments(nextAssignments);
  };

  const useDemo = () => {
    setReceipt(demoReceipt);
    initAssignments(demoReceipt.items);
    setMessage("Demo receipt loaded — add friends and assign the items.");
  };

  const queueImages = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files || []).filter((file) => file.type.startsWith("image/"));
    if (!selected.length) return;

    setUploads((current) => {
      const existingKeys = new Set(current.map((upload) => `${upload.file.name}|${upload.file.size}|${upload.file.lastModified}`));
      const additions = selected
        .filter((file) => !existingKeys.has(`${file.name}|${file.size}|${file.lastModified}`))
        .slice(0, Math.max(0, 8 - current.length))
        .map((file) => ({ id: uid(), file, previewUrl: URL.createObjectURL(file) }));
      return [...current, ...additions].slice(0, 8);
    });

    setMessage("Images added. Add more if the order spans multiple screenshots, then scan them together.");
    event.target.value = "";
  };

  const removeUpload = (id: string) => {
    setUploads((current) => {
      const target = current.find((upload) => upload.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return current.filter((upload) => upload.id !== id);
    });
  };

  const clearUploads = () => {
    uploads.forEach((upload) => URL.revokeObjectURL(upload.previewUrl));
    setUploads([]);
  };

  const scanReceipt = async () => {
    if (!uploads.length) {
      setMessage("Add at least one receipt photo or screenshot first.");
      return;
    }

    setBusy(true);
    setMessage(`Reading ${uploads.length} image${uploads.length > 1 ? "s" : ""} with Gemini and removing overlaps…`);
    try {
      const form = new FormData();
      uploads.forEach((upload) => form.append("receipts", upload.file, upload.file.name));

      const response = await fetch("/api/scan-receipt", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Receipt scan failed.");

      replaceScannedReceipt(data);
      setMessage(
        `Merged ${uploads.length} image${uploads.length > 1 ? "s" : ""} into ${data.items?.length || 0} unique items. Review anything that looks off.`
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not scan receipt.");
    } finally {
      setBusy(false);
    }
  };

  const addFriend = () => {
    const name = newFriend.trim();
    if (!name || friends.some((friend) => friend.name.toLowerCase() === name.toLowerCase())) return;
    const friend = { id: uid(), name };
    setFriends((prev) => [...prev, friend]);
    if (!payerId) setPayerId(friend.id);
    setNewFriend("");
  };

  const addItem = () => {
    const item: ReceiptItem = { id: uid(), name: "New item", quantity: 1, totalPrice: 0, confidence: 1 };
    setReceipt((prev) => ({ ...prev, items: [...prev.items, item] }));
    setAssignments((prev) => ({
      ...prev,
      [item.id]: { shared: false, sharedWith: [], quantities: {} },
    }));
  };

  const updateItem = (id: string, patch: Partial<ReceiptItem>) => {
    setReceipt((prev) => ({ ...prev, items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)) }));
  };

  const removeItem = (id: string) => {
    setReceipt((prev) => ({ ...prev, items: prev.items.filter((item) => item.id !== id) }));
    setAssignments((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const setQuantity = (item: ReceiptItem, friendId: string, delta: number) => {
    setAssignments((prev) => {
      const assignment = prev[item.id] || { shared: false, sharedWith: [], quantities: {} };
      const current = assignment.quantities[friendId] || 0;
      const assignedOther = Object.entries(assignment.quantities).reduce(
        (sum, [id, qty]) => (id === friendId ? sum : sum + qty),
        0
      );
      const maxForFriend = Math.max(0, item.quantity - assignedOther);
      const nextQty = Math.min(maxForFriend, Math.max(0, current + delta));
      return {
        ...prev,
        [item.id]: { ...assignment, shared: false, quantities: { ...assignment.quantities, [friendId]: nextQty } },
      };
    });
  };

  const toggleShared = (itemId: string, friendId: string) => {
    setAssignments((prev) => {
      const assignment = prev[itemId] || { shared: true, sharedWith: [], quantities: {} };
      const exists = assignment.sharedWith.includes(friendId);
      return {
        ...prev,
        [itemId]: {
          ...assignment,
          shared: true,
          sharedWith: exists
            ? assignment.sharedWith.filter((id) => id !== friendId)
            : [...assignment.sharedWith, friendId],
        },
      };
    });
  };

  const splitEveryone = (itemId: string) => {
    setAssignments((prev) => ({
      ...prev,
      [itemId]: {
        ...(prev[itemId] || { quantities: {} }),
        shared: true,
        sharedWith: friends.map((friend) => friend.id),
        quantities: {},
      },
    }));
  };

  const itemSubtotal = useMemo(
    () => round2(receipt.items.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0)),
    [receipt.items]
  );
  const extras = round2(
    Number(receipt.tax || 0) +
      Number(receipt.deliveryFee || 0) +
      Number(receipt.serviceFee || 0) +
      Number(receipt.tip || 0) -
      Number(receipt.discount || 0)
  );

  const totals = useMemo(() => {
    const resultCents: Record<string, number> = Object.fromEntries(friends.map((friend) => [friend.id, 0]));

    const distributeCents = (totalCents: number, ids: string[]) => {
      if (!ids.length) return;
      const sign = totalCents < 0 ? -1 : 1;
      const absolute = Math.abs(totalCents);
      const base = Math.floor(absolute / ids.length) * sign;
      const remainder = absolute % ids.length;
      ids.forEach((id, index) => {
        resultCents[id] = (resultCents[id] || 0) + base + (index < remainder ? sign : 0);
      });
    };

    receipt.items.forEach((item) => {
      const assignment = assignments[item.id];
      if (!assignment) return;
      const itemCents = Math.round(Number(item.totalPrice || 0) * 100);

      if (assignment.shared && assignment.sharedWith.length) {
        const selectedInFriendOrder = friends
          .filter((friend) => assignment.sharedWith.includes(friend.id))
          .map((friend) => friend.id);
        distributeCents(itemCents, selectedInFriendOrder);
      } else if (!assignment.shared && item.quantity > 0) {
        const unitBase = Math.floor(itemCents / item.quantity);
        const extraPennies = itemCents % item.quantity;
        let unitIndex = 0;

        friends.forEach((friend) => {
          const qty = assignment.quantities[friend.id] || 0;
          for (let i = 0; i < qty; i += 1) {
            const unitCents = unitBase + (unitIndex < extraPennies ? 1 : 0);
            resultCents[friend.id] = (resultCents[friend.id] || 0) + unitCents;
            unitIndex += 1;
          }
        });
      }
    });

    if (friends.length) distributeCents(Math.round(extras * 100), friends.map((friend) => friend.id));

    return Object.fromEntries(Object.entries(resultCents).map(([id, cents]) => [id, cents / 100]));
  }, [friends, receipt.items, assignments, extras]);

  const assignedAmount = round2(Object.values(totals).reduce((sum, value) => sum + value, 0));
  const expectedTotal = round2(itemSubtotal + extras);

  const unassigned = receipt.items.filter((item) => {
    const assignment = assignments[item.id];
    if (!assignment) return true;
    if (assignment.shared) return assignment.sharedWith.length === 0;
    const used = Object.values(assignment.quantities).reduce((sum, qty) => sum + qty, 0);
    return used < item.quantity;
  });

  const sendToSplitwise = async () => {
    if (!friends.length || !payerId || unassigned.length) return;
    setBusy(true);
    setMessage("Sending exact shares to Splitwise…");
    try {
      const response = await fetch("/api/splitwise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: `${receipt.merchant || "Grocery"} groceries`,
          payerName: friends.find((friend) => friend.id === payerId)?.name,
          total: expectedTotal,
          shares: friends.map((friend) => ({ name: friend.name, owed: totals[friend.id] || 0 })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Splitwise failed.");
      setMessage("Added to Splitwise ✓");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add to Splitwise.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page-shell">
      <Doodle kind="tomato" className="doodle-a" />
      <Doodle kind="carrot" className="doodle-b" />
      <Doodle kind="bread" className="doodle-c" />
      <Doodle kind="berry" className="doodle-d" />

      <section className="hero">
        <div className="brand-lockup">
          <div className="brand-basket" aria-hidden="true">🛒</div>
          <div className="brand-copy">
            <p className="eyebrow">GROCERY MATH, MINUS THE DRAMA</p>
            <h1>Cart<span>Split</span></h1>
            <div className="crayon-underline" />
          </div>
        </div>
        <p className="hero-copy">Snap every part of the order. We merge overlaps, then you tap who got what.</p>

        <div className="upload-actions">
          <label className="primary-button upload-button">
            <span>📷</span> Take photo
            <input type="file" accept="image/*" capture="environment" onChange={queueImages} disabled={busy} />
          </label>
          <label className="secondary-button upload-button">
            <span>🖼️</span> Add screenshots
            <input type="file" accept="image/*" multiple onChange={queueImages} disabled={busy} />
          </label>
          <button className="ghost-button" onClick={useDemo}>Try demo</button>
        </div>

        {!!uploads.length && (
          <div className="upload-board">
            <div className="upload-board-head">
              <div>
                <strong>{uploads.length} image{uploads.length > 1 ? "s" : ""} ready</strong>
                <span>Overlapping items will be counted once.</span>
              </div>
              <button onClick={clearUploads} disabled={busy}>Clear</button>
            </div>
            <div className="upload-strip">
              {uploads.map((upload, index) => (
                <div className="upload-thumb" key={upload.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={upload.previewUrl} alt={`Receipt screenshot ${index + 1}`} />
                  <span>{index + 1}</span>
                  <button onClick={() => removeUpload(upload.id)} aria-label={`Remove image ${index + 1}`}>×</button>
                </div>
              ))}
              {uploads.length < 8 && (
                <label className="upload-more">
                  <span>＋</span>
                  <small>Add more</small>
                  <input type="file" accept="image/*" multiple onChange={queueImages} disabled={busy} />
                </label>
              )}
            </div>
            <button className="scan-batch-button" onClick={scanReceipt} disabled={busy}>
              {busy ? "Reading your cart…" : `✨ Scan ${uploads.length} image${uploads.length > 1 ? "s" : ""} together`}
            </button>
          </div>
        )}

        {message && <div className="status-bubble">{message}</div>}
      </section>

      <section className="workspace">
        <div className="section-heading">
          <div><p className="step-kicker">01 · REVIEW</p><h2>{receipt.merchant || "Your receipt"}</h2></div>
          <button className="small-button" onClick={addItem}>＋ Add item</button>
        </div>

        <div className="receipt-card">
          {receipt.items.length === 0 ? (
            <div className="empty-state"><span>🧾</span><strong>No receipt yet</strong><p>Add one or more screenshots above, then scan them together.</p></div>
          ) : receipt.items.map((item) => (
            <div className="review-item" key={item.id}>
              <div className="item-main">
                <input className="item-name" value={item.name} onChange={(event) => updateItem(item.id, { name: event.target.value })} />
                <div className="item-meta">{item.category || "Grocery"}{item.confidence && item.confidence < .75 ? <span className="uncertain"> · check this</span> : null}</div>
              </div>
              <label className="mini-field">Qty<input type="number" min="1" step="1" value={item.quantity} onChange={(event) => updateItem(item.id, { quantity: Math.max(1, Number(event.target.value)) })} /></label>
              <label className="mini-field">Price<input type="number" min="0" step="0.01" value={item.totalPrice} onChange={(event) => updateItem(item.id, { totalPrice: Math.max(0, Number(event.target.value)) })} /></label>
              <button className="trash-button" onClick={() => removeItem(item.id)} aria-label={`Delete ${item.name}`}>×</button>
            </div>
          ))}
          {!!receipt.items.length && <div className="receipt-total-row"><span>Items subtotal</span><strong>{money(itemSubtotal)}</strong></div>}
        </div>

        <div className="section-heading friends-heading"><div><p className="step-kicker">02 · FRIENDS</p><h2>Who’s in this cart?</h2></div></div>
        <div className="friends-panel">
          <div className="friend-input"><input placeholder="Friend’s Splitwise name" value={newFriend} onChange={(event) => setNewFriend(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addFriend()} /><button onClick={addFriend}>Add</button></div>
          <div className="friend-chips">
            {friends.map((friend) => <button key={friend.id} className="friend-chip" onClick={() => setFriends((prev) => prev.filter((entry) => entry.id !== friend.id))}>{friend.name}<span>×</span></button>)}
            {!friends.length && <span className="hint">Add everyone who participated. Extra charges are split equally across this group.</span>}
          </div>
          {!!friends.length && <label className="payer-row">Who paid?<select value={payerId} onChange={(event) => setPayerId(event.target.value)}>{friends.map((friend) => <option key={friend.id} value={friend.id}>{friend.name}</option>)}</select></label>}
        </div>

        {!!receipt.items.length && !!friends.length && <>
          <div className="section-heading friends-heading"><div><p className="step-kicker">03 · SPLIT</p><h2>Who got what?</h2></div><span className="helper-text">Use quantities or mark an item shared.</span></div>
          <div className="assignment-list">
            {receipt.items.map((item) => {
              const assignment = assignments[item.id] || { shared: false, sharedWith: [], quantities: {} };
              const assignedQty = Object.values(assignment.quantities).reduce((sum, qty) => sum + qty, 0);
              return <article className="assignment-card" key={item.id}>
                <div className="assignment-title"><div><h3>{item.name}</h3><p>{item.quantity} unit{item.quantity !== 1 ? "s" : ""} · {money(item.totalPrice)}</p></div><button className={assignment.shared ? "mode-button active" : "mode-button"} onClick={() => setAssignments((prev) => ({ ...prev, [item.id]: { ...assignment, shared: !assignment.shared, sharedWith: !assignment.shared ? assignment.sharedWith : [], quantities: !assignment.shared ? {} : assignment.quantities } }))}>{assignment.shared ? "👥 Shared" : "Make shared"}</button></div>
                {assignment.shared ? <>
                  <div className="shared-actions"><button onClick={() => splitEveryone(item.id)}>Share with everyone</button><span>{assignment.sharedWith.length ? `${money(item.totalPrice / assignment.sharedWith.length)} each` : "Select people"}</span></div>
                  <div className="share-grid">{friends.map((friend) => <button key={friend.id} onClick={() => toggleShared(item.id, friend.id)} className={assignment.sharedWith.includes(friend.id) ? "person-toggle selected" : "person-toggle"}><span className="avatar">{friend.name.slice(0,1).toUpperCase()}</span>{friend.name}<span>{assignment.sharedWith.includes(friend.id) ? "✓" : "+"}</span></button>)}</div>
                </> : <>
                  <div className="quantity-grid">{friends.map((friend) => { const qty = assignment.quantities[friend.id] || 0; return <div className="quantity-person" key={friend.id}><div><span className="avatar">{friend.name.slice(0,1).toUpperCase()}</span><strong>{friend.name}</strong></div><div className="counter"><button onClick={() => setQuantity(item, friend.id, -1)}>−</button><span>{qty}</span><button onClick={() => setQuantity(item, friend.id, 1)}>＋</button></div></div>; })}</div>
                  <div className={assignedQty === item.quantity ? "assignment-progress complete" : "assignment-progress"}><span>{assignedQty} / {item.quantity} assigned</span><strong>{assignedQty === item.quantity ? "✓" : `${item.quantity - assignedQty} left`}</strong></div>
                </>}
              </article>;
            })}
          </div>
        </>}

        {!!friends.length && <>
          <div className="section-heading friends-heading"><div><p className="step-kicker">04 · TOTALS</p><h2>Final split</h2></div></div>
          <div className="summary-layout">
            <div className="fees-card">
              <h3>Shared equally</h3>
              {[["Tax","tax"],["Delivery","deliveryFee"],["Service fee","serviceFee"],["Tip","tip"],["Discount","discount"]].map(([label,key]) => <label key={key}><span>{label}</span><div>$<input type="number" min="0" step="0.01" value={receipt[key as keyof ReceiptData] as number} onChange={(event) => setReceipt((prev) => ({ ...prev, [key]: Math.max(0, Number(event.target.value)) }))} /></div></label>)}
              <div className="fee-total"><span>Net shared extras</span><strong>{money(extras)}</strong></div>
            </div>
            <div className="final-card">
              {friends.map((friend) => <div className="total-person" key={friend.id}><div><span className="avatar big">{friend.name.slice(0,1).toUpperCase()}</span><span><strong>{friend.name}</strong>{friend.id === payerId && <small>Paid the bill</small>}</span></div><strong>{money(totals[friend.id] || 0)}</strong></div>)}
              <div className="grand-total"><span>Assigned total</span><strong>{money(assignedAmount)}</strong></div>
              <div className="match-note"><span>Receipt math</span><strong>{money(expectedTotal)}</strong></div>
              {unassigned.length ? <p className="warning">Assign all items before sending to Splitwise. {unassigned.length} item{unassigned.length > 1 ? "s are" : " is"} incomplete.</p> : null}
              <button className="splitwise-button" disabled={busy || !!unassigned.length} onClick={sendToSplitwise}>S ↗ Add exact split to Splitwise</button>
            </div>
          </div>
        </>}
      </section>

      <footer>Made for carts where “I only got two tomatoes” matters. 🍅</footer>
    </main>
  );
}
