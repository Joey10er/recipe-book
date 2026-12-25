/*
  Turns a recipe into one tall picture that can be sent to a friend.
  Recipes are private, so a link wouldn't open for them. A picture does.
*/

const SHARE_WIDTH = 1080;
const SHARE_EDGE = 64; // blank space down each side
const TITLE_FONT = '"Shrikhand", Georgia, serif';
const TEXT_FONT = "Verdana, sans-serif";

// The same colors as style.css
const COLORS = {
  page: "#eef3ee", ink: "#26332b", green: "#1f5a3a",
  butter: "#ffd460", tomato: "#c23a22", quiet: "#59685e",
};

// Gets the photo ready to draw, or gives back null if there isn't one
async function sharePhoto(address) {
  if (!address) return null;
  try {
    const reply = await fetch(address);
    if (!reply.ok) return null;
    const link = URL.createObjectURL(await reply.blob());
    const picture = new Image();
    picture.src = link;
    await picture.decode();
    URL.revokeObjectURL(link);
    return picture;
  } catch {
    return null; // share the recipe without its photo
  }
}

// Splits text into lines that fit the width
function wrapText(pen, text, width) {
  const lines = [""];
  for (const word of text.split(/\s+/)) {
    const longer = (lines[lines.length - 1] + " " + word).trim();
    if (pen.measureText(longer).width <= width || lines[lines.length - 1] === "") {
      lines[lines.length - 1] = longer;
    } else {
      lines.push(word);
    }
  }
  return lines;
}

// Draws the whole picture and gives back how tall it came out
function drawShare(pen, recipe, siteTitle, photo, height) {
  const left = SHARE_EDGE;
  const width = SHARE_WIDTH - SHARE_EDGE * 2;

  function box(x, top, w, h, color, corner) {
    pen.fillStyle = color;
    pen.beginPath();
    pen.roundRect(x, top, w, h, corner);
    pen.fill();
  }
  // Writes text from the given top, and gives back where it ends
  function write(text, x, top, w, font, size, color, gap = 1.45) {
    pen.font = font.replace("SIZE", size + "px");
    pen.fillStyle = color;
    for (const line of wrapText(pen, text, w)) {
      pen.fillText(line, x, top + size);
      top += size * gap;
    }
    return top;
  }
  const title = "SIZE " + TITLE_FONT;
  const plain = "SIZE " + TEXT_FONT;
  const bold = "bold SIZE " + TEXT_FONT;

  pen.fillStyle = COLORS.page;
  pen.fillRect(0, 0, SHARE_WIDTH, height);

  // The tablecloth, with the site name on its label
  pen.fillStyle = "white";
  pen.fillRect(0, 0, SHARE_WIDTH, 180);
  pen.fillStyle = "rgba(31, 90, 58, 0.35)";
  for (let x = 0; x < SHARE_WIDTH; x += 72) pen.fillRect(x, 0, 36, 180);
  for (let top = 0; top < 180; top += 72) pen.fillRect(0, top, SHARE_WIDTH, 36);
  pen.font = "48px " + TITLE_FONT;
  const labelWidth = Math.min(pen.measureText(siteTitle).width + 72, width);
  box((SHARE_WIDTH - labelWidth) / 2, 45, labelWidth, 90, COLORS.butter, 12);
  pen.fillStyle = COLORS.green;
  pen.textAlign = "center";
  pen.fillText(siteTitle, SHARE_WIDTH / 2, 106, labelWidth - 40);
  pen.textAlign = "left";
  let y = 228;

  if (photo) {
    // Crop to 4:3 from the middle, like the site does
    const tall = (width * 3) / 4;
    const scale = Math.max(width / photo.naturalWidth, tall / photo.naturalHeight);
    const cropW = width / scale;
    const cropH = tall / scale;
    pen.save();
    pen.beginPath();
    pen.roundRect(left, y, width, tall, 20);
    pen.clip();
    pen.drawImage(photo, (photo.naturalWidth - cropW) / 2, (photo.naturalHeight - cropH) / 2,
      cropW, cropH, left, y, width, tall);
    pen.restore();
    y += tall + 36;
  }

  y = write(recipe.name, left, y, width, title, 68, COLORS.green, 1.2) + 12;
  if (recipe.details) y = write(recipe.details, left, y, width, plain, 30, COLORS.quiet);
  y += 28;

  // Ingredients: work out the height first, so the white box can go behind them
  const groups = typeof recipe.ingredients[0] === "object"
    ? recipe.ingredients
    : [{ heading: "", items: recipe.ingredients }];
  function writeIngredients(top) {
    top = write("Ingredients", left + 36, top + 28, width, title, 44, COLORS.green, 1.4);
    for (const group of groups) {
      if (group.heading) top = write(group.heading, left + 36, top + 14, width - 72, bold, 30, COLORS.ink);
      for (const item of group.items) {
        write("•", left + 36, top, 40, plain, 30, COLORS.ink);
        top = write(item, left + 68, top, width - 104, plain, 30, COLORS.ink) + 6;
      }
    }
    return top + 24;
  }
  const end = writeIngredients(y);
  box(left, y, width, end - y, "white", 20);
  y = writeIngredients(y) + 36;

  y = write("Steps", left, y, width, title, 44, COLORS.green, 1.4) + 4;
  recipe.steps.forEach((step, i) => {
    write(i + 1 + ".", left, y - 4, 80, title, 38, COLORS.tomato);
    y = write(step, left + 76, y, width - 76, plain, 30, COLORS.ink) + 16;
  });

  if (recipe.tip) {
    pen.font = "30px " + TEXT_FONT;
    const lines = wrapText(pen, "Tip: " + recipe.tip, width - 72).length;
    box(left, y + 12, width, lines * 43.5 + 48, COLORS.butter, 12);
    y = write("Tip: " + recipe.tip, left + 36, y + 34, width - 72, plain, 30, COLORS.ink) + 26;
  }
  return Math.ceil(y + 48);
}

// Gives back the finished picture as a JPG file
async function makeSharePicture(recipe, siteTitle) {
  const [photo] = await Promise.all([
    sharePhoto(recipe.photo),
    document.fonts.load("48px " + TITLE_FONT),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_WIDTH;
  canvas.height = 10;
  // Draw once just to find the height, then again at the right size
  const height = drawShare(canvas.getContext("2d"), recipe, siteTitle, photo, 10);
  canvas.height = height;
  drawShare(canvas.getContext("2d"), recipe, siteTitle, photo, height);

  const blob = await new Promise((done, fail) =>
    canvas.toBlob((made) => (made ? done(made) : fail(new Error("No picture"))), "image/jpeg", 0.9)
  );
  const fileName = recipe.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "recipe";
  return new File([blob], fileName + ".jpg", { type: "image/jpeg" });
}

// The same recipe as plain text, for a message or email
function recipeAsText(recipe) {
  return [
    recipe.name,
    recipe.details,
    "\nIngredients\n" + ingredientsToText(recipe.ingredients).replace(/^(?!.*:$)/gm, "- "),
    "\nSteps\n" + recipe.steps.map((step, i) => i + 1 + ". " + step).join("\n"),
    recipe.tip && "\nTip: " + recipe.tip,
  ].filter(Boolean).join("\n");
}
