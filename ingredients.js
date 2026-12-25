/*
  Turns a recipe's ingredient lines into plain shopping names, so that
  "2 garlic cloves, minced" and "3 garlic cloves, smashed" are both "Garlic".

  It follows simple rules, so it won't get every line right. To fix an odd
  name, add a word to one of the lists below or reword the recipe's line.
*/

// Words that measure an ingredient, rather than name it
const UNITS =
  "cups?|c|tablespoons?|tbsps?|teaspoons?|tsps?|ounces?|oz|fl|pounds?|lbs?|grams?|g|kg|ml|liters?|l|" +
  "quarts?|pints?|inch(?:es)?|cans?|tins?|jars?|bottles?|bags?|box(?:es)?|packages?|pkgs?|packets?|packs?|" +
  "containers?|cartons?|scoops?|handfuls?|pinch(?:es)?|dash(?:es)?|splash(?:es)?|drizzles?|sprigs?|" +
  "bunch(?:es)?|heads?|slices?|pieces?|sticks?|stalks?|knobs?";

// Words about size or preparation that don't change what you'd buy
const DESCRIPTIONS =
  "extra[- ]large|extra[- ]virgin|large|medium|small|big|heaping|level|packed|ripe|fresh|freshly ground|freshly|" +
  "finely|thinly|roughly|coarsely|chopped|diced|minced|sliced|grated|melted|softened|crushed|smashed|" +
  "peeled|pitted|halved|cubed|cooked|drained|rinsed|toasted|unsalted|salted|boneless|skinless|about";

const AMOUNT = /^(?:(?:\d+(?:[.,/]\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞]|an?|one|two|three|four|half|some|to|or|x|of|[-–+])(?=[\s\d¼½¾⅓⅔⅛⅜⅝⅞–-]|$)|\d+(?=[a-z]))[\s-]*/i;
const UNIT = new RegExp("^(?:" + UNITS + ")\\.?(?=\\s|$)\\s*", "i");
const DESCRIPTION = new RegExp("^(?:" + DESCRIPTIONS + ")(?=[\\s,]|$)[\\s,]*", "i");

// Takes the amounts and descriptions off the front of a line
function plainName(line) {
  let name = line.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  let canned = false;
  let before;
  do {
    before = name;
    name = name.replace(AMOUNT, "");
    if (/^(?:cans?|tins?)\s/i.test(name)) canned = true;
    name = name.replace(UNIT, "").replace(DESCRIPTION, "");
  } while (name !== before);

  name = name
    .split(",")[0] // drops ", minced"
    .replace(/\s+(?:to taste|to serve|to finish|for|plus|optional)\b.*$/i, "")
    .trim();
  if (/^(?:garlic cloves?|cloves? (?:of )?garlic)$/i.test(name)) name = "garlic";
  if (canned && name) name = "canned " + name;
  return name;
}

// "Tomatoes" and "tomato" should count as the same thing
function matchKey(name) {
  return name
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/ies$/, "y")
    .replace(/(o|sh|ch|x|ss)es$/, "$1")
    .replace(/([^su])s$/, "$1");
}

// Gives back the ingredients in one line. Usually one, but "salt and pepper" is two.
function readIngredient(line) {
  const optional = /\boptional\b/i.test(line);
  const name = plainName(line);
  const names = /^(?:\w+ )?salt (?:and|&) (?:\w+ )*pepper$/i.test(name)
    ? ["Salt", "Black pepper"]
    : [name];
  return names
    .filter((each) => each && !/^(?:\w+ )?water$/i.test(each)) // everyone has water
    .map((each) => ({
      key: matchKey(each).slice(0, 200),
      label: (each[0].toUpperCase() + each.slice(1)).slice(0, 200),
      optional,
    }));
}

// Every different ingredient in one recipe
function recipeIngredients(recipe) {
  const lines = recipe.ingredients.flatMap((entry) =>
    typeof entry === "string" ? entry : entry.items
  );
  const found = new Map();
  for (const item of lines.flatMap(readIngredient)) {
    const same = found.get(item.key);
    if (!same || (same.optional && !item.optional)) found.set(item.key, item);
  }
  return [...found.values()];
}

// Every different ingredient in all the recipes, in alphabetical order
function allIngredients(recipeList) {
  const found = new Map();
  for (const item of recipeList.flatMap(recipeIngredients)) {
    if (!found.has(item.key)) found.set(item.key, item);
  }
  return [...found.values()].sort((a, b) => a.label.localeCompare(b.label));
}
