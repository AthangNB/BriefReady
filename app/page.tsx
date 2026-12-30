"use client";
import { defaults, factors, rank } from "./priority";
import { useState } from "react";
import { blank, review, type Item, type Status } from "./review";

const example =
  "Build a modern website quickly. We might want payments later. I will supply the photos.";
const statuses: Status[] = ["Confirmed", "Unclear", "Missing"];
export default function Home() {
  const [input, setInput] = useState("");
  const [rows, setRows] = useState<Item[] | null>(null);
  const [selected, select] = useState("");
  const [notice, tell] = useState("");
  const [manual, show] = useState("");
  const [ai, setAI] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("Local review");
  const [warning, warn] = useState("");
  async function analyse() {
    if (busy || !input.trim()) return;
    reset();
    warn("");
    setMode("Local review");
    if (ai) {
      setBusy(true);
      try {
        const res = await fetch("/api/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ source: input }),
          signal: AbortSignal.timeout(47000),
        });
        const data = await res.json().catch(() => ({
          error:
            "Review endpoint returned an unreadable response (HTTP " +
            res.status +
            ").",
        }));
        if (res.ok && Array.isArray(data.items) && data.items.length) {
          setRows(data.items);
          setMode("Gemini review");
          if (data.skipped)
            warn(
              "Partial Gemini review. Skipped " +
                data.skipped +
                " unverified finding(s). Check the original for omissions.",
            );
          window.scrollTo(0, 0);
          return;
        }
        warn(data.error || "AI unavailable.");
      } catch (e) {
        warn(
          e instanceof Error && e.name === "TimeoutError"
            ? "Browser timed out waiting for BriefReady."
            : "Browser could not reach the review endpoint.",
        );
      } finally {
        setBusy(false);
      }
    }
    setRows(review(input));
    window.scrollTo(0, 0);
  }
  const items = rows ?? [];
  const [weights, setWeights] = useState(defaults);
  const ranked = rank(items, weights);
  const byItem = new Map(
    ranked.map((entry, index) => [entry.item, { ...entry, index }]),
  );
  const questions = ranked
    .map(({ item }, index) => index + 1 + ". " + item.question.trim())
    .join("\n");
  const tasks = items.filter((i) => i.task && i.status === "Confirmed");
  const output = [
    "PROJECT BRIEF",
    ...statuses.map(
      (s) =>
        s.toUpperCase() +
        "\n" +
        (items
          .filter((i) => i.status === s)
          .map(
            (i) =>
              "- " +
              i.text +
              (s === "Confirmed" ? "" : " — To be confirmed") +
              (i.quote ? "\n  Source: “" + i.quote + "”" : "") +
              (i.approved ? "\n  Approved reply: " + i.answer : ""),
          )
          .join("\n") || "None recorded"),
    ),
    "DELIVERABLES\n" +
      (tasks.map((i) => (i.done ? "[x] " : "[ ] ") + i.text).join("\n") ||
        "To be confirmed"),
    "CLIENT QUESTIONS\n" + (questions || "None recorded"),
    "ORIGINAL REQUEST\n" + input,
  ].join("\n\n");
  function reset() {
    tell("");
    show("");
    select("");
  }
  function patch(n: number, changes: Partial<Item>) {
    if (
      changes.question !== undefined ||
      changes.text !== undefined ||
      changes.status !== undefined
    ) {
      changes.ratings = undefined;
      changes.manualRating = false;
    }
    setRows(items.map((i, k) => (k === n ? { ...i, ...changes } : i)));
    tell("");
    show("");
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      tell("Copied to clipboard");
      show("");
    } catch {
      show(text);
      tell("Select the text below and press Ctrl+C.");
    }
  }
  const pos = selected ? input.indexOf(selected) : -1;
  return (
    <main>
      <header>
        <strong>
          BriefReady<span>.</span>
        </strong>
        <small>{rows ? mode : ai ? "Gemini selected" : "Local review"}</small>
      </header>
      {!rows ? (
        <section className="intro">
          <div className="hero">
            <h1>
              What’s in
              <br />
              the <em>brief?</em>
            </h1>
            <p>
              Paste a client request to see what’s clear, what’s missing and
              what to ask next.
            </p>
          </div>
          <div className="panel">
            <div className="line">
              <label htmlFor="request">Client request</label>
              <button
                disabled={busy}
                className="link"
                onClick={() => {
                  if (
                    !input ||
                    window.confirm(
                      "Replace the current request with an example?",
                    )
                  )
                    setInput(example);
                }}
              >
                Try an example ↗
              </button>
            </div>
            <textarea
              id="request"
              disabled={busy}
              maxLength={6000}
              placeholder="We need a new website for our café…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <label className="check">
              <input
                type="checkbox"
                disabled={busy}
                checked={ai}
                onChange={(e) => setAI(e.target.checked)}
              />
              Use Gemini for this request
            </label>
            <small>
              {ai
                ? "The request will go to Google. Free-tier data may be used to improve products. Remove private information first."
                : "Local mode uses rules on this device. No text is sent to Gemini."}
            </small>
            <div className="line" style={{ marginTop: 16 }}>
              <small>{input.length} / 6,000</small>
              <button
                className="primary"
                disabled={busy || !input.trim()}
                onClick={analyse}
              >
                {busy
                  ? "Reviewing…"
                  : ai
                    ? "Review with Gemini →"
                    : "Review request →"}
              </button>
            </div>
          </div>
          <footer>Copy your work before refreshing.</footer>
        </section>
      ) : (
        <>
          <div className="line">
            <h2>Draft brief</h2>
            {warning && (
              <p role="alert">
                {warning}
                {mode === "Local review"
                  ? " Showing local results instead."
                  : ""}
              </p>
            )}
            <button
              onClick={() => {
                if (
                  window.confirm(
                    "Return to the request? This discards draft edits.",
                  )
                ) {
                  setRows(null);
                  setAI(false);
                  reset();
                }
              }}
            >
              Edit request
            </button>
          </div>
          <div className="grid">
            <aside>
              <div className="panel">
                <h3>Original request</h3>
                <blockquote>
                  {pos < 0 ? (
                    input
                  ) : (
                    <>
                      {input.slice(0, pos)}
                      <mark>{selected}</mark>
                      {input.slice(pos + selected.length)}
                    </>
                  )}
                </blockquote>
                <button className="primary" onClick={() => copy(output)}>
                  Copy full brief
                </button>{" "}
                <button disabled={!questions} onClick={() => copy(questions)}>
                  Copy questions
                </button>
                <p role="status">{notice}</p>
                {manual && (
                  <textarea
                    aria-label="Manual copy"
                    readOnly
                    onFocus={(e) => e.target.select()}
                    value={manual}
                  />
                )}
              </div>
              <div className="panel">
                <h3>Deliverables ({tasks.length})</h3>
                {tasks.map((i) => (
                  <label className="check" key={items.indexOf(i)}>
                    <input
                      type="checkbox"
                      checked={i.done}
                      onChange={(e) =>
                        patch(items.indexOf(i), { done: e.target.checked })
                      }
                    />
                    {i.text}
                  </label>
                ))}
                {!tasks.length && <p>To be confirmed</p>}
              </div>
            </aside>
            <section>
              {ranked.length > 0 && (
                <div className="panel queue">
                  <div className="line">
                    <h3>Ask first</h3>
                    <small>{ranked.length} open</small>
                  </div>
                  <p>{ranked[0].item.question}</p>
                  <details>
                    <summary>
                      View ranked questions &amp; adjust weights
                    </summary>
                    <ol>
                      {ranked.map(({ item, points, level }, j) => (
                        <li key={j}>
                          <b className={level}>
                            {level} · {points}/100
                          </b>{" "}
                          {item.question}
                        </li>
                      ))}
                    </ol>
                    <small>
                      Weights are relative. Each rating is out of 5. High starts
                      at 70, medium at 40. Ties keep their original order.
                    </small>
                    {factors.map((factor, index) => (
                      <label className="weight" key={factor}>
                        {factor}
                        <input
                          aria-label={factor + " weight"}
                          type="range"
                          min="0"
                          max="100"
                          value={weights[index]}
                          onChange={(e) => {
                            const next = weights.map((w, k) =>
                              k === index ? Number(e.target.value) : w,
                            );
                            if (next.some(Boolean)) {
                              setWeights(next);
                              tell("");
                              show("");
                            }
                          }}
                        />
                        {weights[index]}
                      </label>
                    ))}
                    <button
                      onClick={() => {
                        setWeights(defaults);
                        tell("");
                        show("");
                      }}
                    >
                      Reset weights
                    </button>
                  </details>
                </div>
              )}
              <p className="hint">
                Select a detail to edit it, check its source or add a client
                reply.
              </p>
              {statuses.map((status) => (
                <div key={status} className="group">
                  <h3 className={status}>
                    {status} · {items.filter((i) => i.status === status).length}
                  </h3>
                  {items.map((i, k) =>
                    i.status !== status ? null : (
                      <article key={k}>
                        <details>
                          <summary>
                            {byItem.has(i) && (
                              <b className={"rank " + byItem.get(i)?.level}>
                                #{(byItem.get(i)?.index ?? 0) + 1} ·{" "}
                                {byItem.get(i)?.level} · {byItem.get(i)?.points}
                              </b>
                            )}
                            <span>{i.text || "New detail"}</span>
                            {status !== "Confirmed" && (
                              <small>{i.question}</small>
                            )}
                          </summary>
                          <div className="editor">
                            {byItem.has(i) && (
                              <fieldset>
                                <legend>
                                  Priority ratings ·{" "}
                                  {i.manualRating
                                    ? "Your edits"
                                    : i.ratings
                                      ? "Gemini estimate"
                                      : "Local estimate"}
                                </legend>
                                {factors.map((factor, index) => (
                                  <label key={factor} className="weight">
                                    {factor}
                                    <input
                                      type="range"
                                      aria-label={factor + " rating"}
                                      min="0"
                                      max="5"
                                      value={byItem.get(i)?.values[index]}
                                      onChange={(e) =>
                                        patch(k, {
                                          manualRating: true,
                                          ratings: byItem
                                            .get(i)
                                            ?.values.map((v, j) =>
                                              j === index
                                                ? Number(e.target.value)
                                                : v,
                                            ),
                                        })
                                      }
                                    />
                                    {byItem.get(i)?.values[index]}/5
                                  </label>
                                ))}
                                <small>
                                  Editing the wording resets the ratings to
                                  local estimates.
                                </small>
                              </fieldset>
                            )}
                            <div className="line">
                              <select
                                className={i.status}
                                aria-label="Status"
                                value={i.status}
                                onChange={(e) =>
                                  patch(k, {
                                    status: e.target.value as Status,
                                    task: false,
                                    approved: false,
                                    done: false,
                                    question:
                                      i.question ||
                                      "Could you confirm this detail?",
                                  })
                                }
                              >
                                {statuses.map((s) => (
                                  <option key={s}>{s}</option>
                                ))}
                              </select>
                              <button
                                className="link"
                                onClick={() => {
                                  setRows(items.filter((_, n) => n !== k));
                                  reset();
                                }}
                              >
                                Remove
                              </button>
                            </div>
                            <input
                              aria-label="Brief detail"
                              placeholder="Enter a detail"
                              value={i.text}
                              onChange={(e) =>
                                patch(k, { text: e.target.value })
                              }
                            />
                            {i.quote && (
                              <button
                                className="source"
                                onClick={() => {
                                  select(i.quote);
                                  if (window.innerWidth < 800)
                                    document
                                      .querySelector("aside")
                                      ?.scrollIntoView();
                                }}
                              >
                                “{i.quote}” ↗
                              </button>
                            )}
                            {i.status === "Confirmed" ? (
                              <>
                                {i.approved && (
                                  <p>Approved reply: {i.answer}</p>
                                )}
                                <label className="check">
                                  <input
                                    type="checkbox"
                                    checked={i.task}
                                    onChange={(e) =>
                                      patch(k, {
                                        task: e.target.checked,
                                        done: false,
                                      })
                                    }
                                  />
                                  Include in deliverables
                                </label>
                              </>
                            ) : (
                              <>
                                <label>
                                  Ask the client
                                  <textarea
                                    value={i.question}
                                    onChange={(e) =>
                                      patch(k, { question: e.target.value })
                                    }
                                  />
                                </label>
                                <input
                                  aria-label="Client reply"
                                  placeholder="Add the client’s reply…"
                                  value={i.answer}
                                  onChange={(e) =>
                                    patch(k, { answer: e.target.value })
                                  }
                                />
                                <button
                                  disabled={!i.answer.trim()}
                                  onClick={() =>
                                    patch(k, {
                                      status: "Confirmed",
                                      text: i.answer.trim(),
                                      approved: true,
                                      task: false,
                                    })
                                  }
                                >
                                  Approve reply
                                </button>
                              </>
                            )}
                          </div>
                        </details>
                      </article>
                    ),
                  )}
                </div>
              ))}
              <button onClick={() => setRows([...items, blank()])}>
                + Add detail
              </button>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
