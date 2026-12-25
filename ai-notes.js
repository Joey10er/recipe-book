/*
  Helps people tidy a recipe with their own AI chat, for free:
  1. aiRequest() adds instructions to their rough notes, ready to copy
  2. readAnswer() turns the AI's reply into a recipe
  Nothing here talks to an AI. The person copies and pastes.
*/

function aiRequest(notes) {
  return `Please tidy up my recipe notes. Reply in plain text only, in exactly this layout, with nothing before or after it:

Name: the dish
Serves and time: Serves 4 · 35 minutes
Ingredients:
one per line, amount first
Steps:
one per line, in cooking order
Tip: only if my notes have one

Keep my ingredients and amounts, and fix the spelling. Don't invent amounts I didn't give. If I left out the servings or time, estimate them. If the dish has separate parts, such as a steak and a sauce, put a heading ending in a colon above each part's ingredients.

My notes:
${notes.trim() || "(write your recipe notes here)"}`;
}

// The titles to look for in the reply, and which part of the recipe each one starts
const PARTS = [
  ["name", /^(?:recipe )?(?:name|title)\s*:\s*/i],
  ["details", /^(?:serv(?:es|ings?) and time|details)\s*:\s*/i],
  ["ingredients", /^ingredients\s*(?::\s*|$)/i],
  ["steps", /^(?:steps|instructions|directions|method)\s*(?::\s*|$)/i],
  ["tip", /^(?:tips?|notes?)\s*:\s*/i],
];

function readAnswer(text) {
  const found = { name: [], details: [], ingredients: [], steps: [], tip: [] };
  let part = "name"; // if there's no "Name:", the first line is the name

  for (let line of text.split("\n")) {
    // Take off formatting some AIs add, such as **bold**, # headings and bullets
    line = line.replace(/\*\*|__|`/g, "").replace(/^\s*(?:#+|[-*•])\s+/, "").trim();
    if (!line || /^-+$/.test(line)) continue;

    const start = PARTS.find(([, title]) => title.test(line));
    if (start) {
      part = start[0];
      line = line.replace(start[1], "");
    }
    if (part === "steps") line = line.replace(/^(?:step\s*)?\d+\s*[.):]\s+/i, "");
    if (line) found[part].push(line);
  }

  const tip = found.tip.join(" ");
  return {
    name: (found.name[0] || "").slice(0, 120),
    details: (found.details[0] || "").slice(0, 120),
    ingredients: found.ingredients,
    steps: found.steps,
    tip: /^\(?(?:none|n\/a)\b/i.test(tip) ? "" : tip,
  };
}
