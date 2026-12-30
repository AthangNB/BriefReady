export type Status = "Confirmed" | "Unclear" | "Missing";
export type Item = {
  ratings?: number[];
  manualRating?: boolean;
  status: Status;
  text: string;
  quote: string;
  question: string;
  task: boolean;
  done: boolean;
  answer: string;
  approved: boolean;
};
export function blank(): Item {
  return {
    status: "Missing",
    text: "",
    quote: "",
    question: "",
    task: false,
    done: false,
    answer: "",
    approved: false,
  };
}
const deliverable =
  /\b(web\s?site|webpage|web app|landing page|app|dashboard|logo|brochure|poster|video|report|platform|store|portal|chatbot|flyer|presentation|newsletter|mobile application|contact form|booking form|product page|blog|portfolio|wireframes?|prototype)\b/i;
const optional =
  /\b(might|maybe|could|possibly|if possible|later|optional|perhaps|consider|eventually|would be nice|ideally|not sure)\b|\?/i;
const vague =
  /\b(modern|quickly|asap|simple|fast|soon|clean|nice|professional|user.friendly|easy|beautiful|intuitive|affordable|premium|sleek|minimal|urgent|quick|cheap|responsive-ish|etc)\b/gi;
const time = /^(quickly|asap|fast|soon|urgent|quick)$/i;
export function review(source: string): Item[] {
  const items: Item[] = [];
  const add = (part: Partial<Item>) => items.push({ ...blank(), ...part });
  const lines = source
    .split(/(?<=[.!?;])\s+|\n\s*\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const quote of lines) {
    const object = quote.match(deliverable)?.[0];
    const terms = Array.from(new Set(quote.match(vague) || []));
    if (
      optional.test(quote) ||
      /\b(no|not|never|without|exclude|don't|do not|instead|or)\b/i.test(quote)
    ) {
      add({
        status: "Unclear",
        quote,
        text: "Scope needs review",
        question:
          "What should we include or exclude from the first release for “" +
          quote +
          "”?",
      });
      continue;
    }
    if (terms.length) {
      if (
        object &&
        /\b(build|need|create|make|design|want|develop)\b/i.test(quote)
      )
        add({
          status: "Confirmed",
          quote,
          text:
            /website/i.test(object) && /for (my|our|the) business/i.test(quote)
              ? "Build a website for the client’s business"
              : "Deliver " + object,
          task: true,
        });
      const style = terms.filter((t) =>
        /^(professional|modern|clean|beautiful|premium|minimal|sleek|nice)$/i.test(
          t,
        ),
      );
      if (style.length)
        add({
          status: "Unclear",
          quote,
          text: "Visual style (“" + style.join("”, “") + "”)",
          question:
            "Can you share a design reference and tell us what you like about it?",
        });
      for (const term of terms.filter((t) => !style.includes(t))) {
        const ease = /^easy$/i.test(term);
        add({
          status: "Unclear",
          quote,
          text: time.test(term)
            ? "Delivery date (“" + term + "”)"
            : ease
              ? "Ease of use"
              : term,
          question: time.test(term)
            ? "What date are you aiming for, and do you need a draft or the final delivery by then?"
            : ease
              ? "What should visitors be able to do with minimal effort?"
              : "What would “" + term + "” look like in practice?",
        });
      }
      continue;
    }
    if (
      object ||
      /\b(need|want|build|design|include|must|provide|supply|send|deliver|create|budget|deadline|launch|by|will|should|require|add|implement)\b/i.test(
        quote,
      )
    ) {
      const responsibility =
        /\b(i|we|client)\s*(will|shall|['’]ll)\s+(send|provide|supply|share)|\b(budget|deadline)\b/i.test(
          quote,
        );
      add({
        status: "Confirmed",
        quote,
        text: quote,
        task:
          !responsibility &&
          (!!object || /\b(add|build|create|implement|include)\b/i.test(quote)),
      });
    } else
      add({
        status: "Unclear",
        quote,
        text: "Context to check",
        question: "What action, if any, should follow from “" + quote + "”?",
      });
  }
  const styles = items.filter((i) => i.text.startsWith("Visual style"));
  if (styles.length > 1) {
    const first = styles[0];
    first.text =
      "Visual style (" +
      styles.map((i) => i.text.slice(14, -1)).join(", ") +
      ")";
    const end = styles[styles.length - 1];
    first.quote = source.slice(
      source.indexOf(first.quote),
      source.lastIndexOf(end.quote) + end.quote.length,
    );
    for (const other of styles.slice(1)) items.splice(items.indexOf(other), 1);
  }
  const facts = items
    .filter((i) => i.status === "Confirmed")
    .map((i) => i.text)
    .join(" ");
  const gaps = [
    [
      "Scope",
      /website/i.test(facts)
        ? "Which pages and features should the website include at launch?"
        : "Which deliverables and features must be ready for the first release?",
      !items.some((i) => i.task) ||
        !/(\d+|one|two|three|four|five|form|login|booking|checkout|pages|features|includes?)/i.test(
          facts,
        ),
    ],
    [
      "Deadline",
      "When do you need the first draft and the final delivery?",
      !items.some(
        (i) => time.test(i.text) || i.text.startsWith("Delivery date"),
      ) && !/\b(by|deadline|before|due|within|days?|weeks?)\b/i.test(facts),
    ],
    [
      "Content ownership",
      "Who will supply the copy, images or other project materials?",
      !/\b(provide|supply|send|share)\b/i.test(facts),
    ],
    [
      "Acceptance criteria",
      "Who signs off, and what will they check before approval?",
      !/\b(approval|approve|sign.off|acceptance)\b/i.test(facts),
    ],
  ] as const;
  for (const [text, question, missing] of gaps)
    if (missing) add({ text, question });
  return reconcile(source, items).sort((a, b) => priority(a) - priority(b));
}
function priority(i: Item) {
  if (i.status === "Confirmed") return 0;
  if (/scope/i.test(i.text)) return 1;
  if (
    time.test(i.text) ||
    i.text.startsWith("Delivery date") ||
    i.text === "Deadline"
  )
    return 2;
  return i.status === "Missing" ? 3 : 4;
}

// Apply after extraction, before user edits. Keep each original sentence as evidence.
export function reconcile(source: string, rows: Item[]): Item[] {
  let result = [...rows];
  const lines = source.split(/(?<=[.!?])\s+|\n\s*\n+/).map(s => s.trim()).filter(Boolean);
  result = expandTasks(lines, result);
  function issue(quote: string, text: string, question: string, ratings: number[], topic: RegExp) {
    result = result.filter(i => {
      if (i.task) return true;
      if (i.quote && !quote.includes(i.quote) && !i.quote.includes(quote)) return true;
      return !(topic.test(i.text) || (i.quote === quote && /^(Scope needs review|Context to check)$/.test(i.text)));
    });
    result.push({...blank(), status:"Unclear", quote, text, question, ratings});
  }
  for (const line of lines) {
    const money = [...line.matchAll(/(₹|\$|€|£|INR|USD)\s*(\d[\d,]*(?:\.\d+)?)\b/gi)];
    if (money.length === 2 && /\bbudget\b/i.test(line) &&
        !/\b(k|lakh|crore|million|monthly|annual|per|remaining)\b/i.test(line)) {
      const [a,b] = money;
      const between = line.slice(a.index! + a[0].length, b.index).replace(/\s+/g, " ");
      if (a[1].toUpperCase() === b[1].toUpperCase() &&
          Number(a[2].replaceAll(",","")) > Number(b[2].replaceAll(",","")) &&
          /\bbudget\b/i.test(line.slice(0,a.index)) &&
          /(?:cannot spend more than|can['’]t spend more than|cannot exceed|capped at|hard (?:cap|limit) (?:is|of)|maximum (?:is|of))\s*$/i.test(between)) {
        issue(line, `Stated budget of ${a[0]} exceeds the ${b[0]} cap`,
          `Should we plan around the ${b[0]} cap, and what does the ${a[0]} figure cover?`,
          [4,5,5,4], /budget|spend|cap\b|cost ceiling|₹|\$|€|£/i);
      }
    }
    const target = line.match(/\bwithin\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+(?:business\s+)?(?:days?|weeks?|months?)\b/i);
    if (target && /\bno\s+(?:strict|fixed|firm|hard)\s+deadline\b/i.test(line)) {
      issue(line, `Target of ${target[0].replace(/^within\s+/i,"")} with no firm deadline`,
        `You’d like delivery ${target[0]}. How much flexibility is there if we need more time?`,
        [3,2,3,5], /deadline|timeline|timeframe|delivery (date|target)|launch (date|target)|schedule|\b(?:days?|weeks?|months?)\b/i);
    }
  }
  return result;
}

// Only split lists when every clause starts with a recognised action.
function expandTasks(lines: string[], rows: Item[]): Item[] {
  const task = (text: string, quote: string): Item => ({
    ...blank(), status: "Confirmed", task: true, text, quote,
  });
  const clean = (s: string) => s.replace(/\s+/g, " ").trim();
  const cod = /\b(?:cash[ -]on[ -]delivery|COD)\b/i;
  const store = lines.find(q =>
    /\b(?:build|create|develop|need) an? online store[.!]?$/i.test(clean(q)) &&
    !/\b(?:not|never|might|maybe|could|if|don't|later)\b/i.test(q));
  for (const quote of lines) {
    const line = clean(quote);
    if (/^(?:cash[ -]on[ -]delivery|COD) is (?:definitely )?(?:required|mandatory|essential)[.!]?$/i.test(line)
        && !lines.some(q => cod.test(q) && /\b(?:not|no|exclude|optional|without|never)\b/i.test(q))) {
      rows = rows.filter(i => !(i.quote && quote.includes(i.quote) &&
        (cod.test(i.text) || i.text === "Context to check")));
      if (!rows.some(i => i.task && cod.test(i.text)))
        rows.push(task("Support cash on delivery.", quote));
    }
    const list = line.match(/^(?:(?:we|i) need (customers|users|visitors|members|admins) to |(customers|users|visitors|members|admins) (?:must|should) (?:be able to )?)(.+?)[.!]?$/i);
    if (!list || /\b(?:if|or|optional|maybe|later|not|without|except|might|instead|unless|only)\b|\?/i.test(line)) continue;
    const actions = list[3].trim().split(/,\s*(?:and\s+)?|\s+and\s+/i);
    if (actions.length < 2 || !actions.every(a =>
      /^(browse|add|create|track|view|edit|delete|save|download|upload|search|filter|book|send|receive|export|manage|cancel|update|share|submit|pay|remove|compare|select|review|print|schedule)\s+\S/i.test(a))) continue;
    const actor = (list[1] || list[2]).toLowerCase();
    rows = rows.filter(i => {
      if (!i.quote || !quote.includes(i.quote)) return true;
      if (i.status !== "Confirmed") return !/^(Context to check|Scope needs review)$/.test(i.text);
      return /\b(?:online store|website|application|platform|app)\b/i.test(i.text) && !store;
    });
    if (store) {
      // Preserve additional scope in combined items, but shorten a shopping-only parent.
      rows = rows.map(i => {
        if (!i.task || !/online store/i.test(i.text)) return i;
        const parts = i.text.split(/\s+(?:with|including|featuring)\s+/i);
        if (parts.length !== 2 || !/^(?:(?:product browsing|browsing|shopping cart|cart functionality|cart|user accounts?|account creation|order tracking|and)[,. ]*)+$/i.test(parts[1])) return i;
        return task(parts[0] + ".", store);
      });
      if (!rows.some(i => i.task && /online store/i.test(i.text)))
        rows.push(task("Build an online store.", store));
    }
    for (const action of actions) {
      const text = `Let ${actor} ${action}.`;
      if (!rows.some(i => i.task && i.text === text)) rows.push(task(text, quote));
    }
  }
  return rows;
}
