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
    .split(/(?<=[.!?;])\s+|[\n]+/)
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
  return items.sort((a, b) => priority(a) - priority(b));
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
