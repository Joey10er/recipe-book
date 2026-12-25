/*
  Code shared by every page: who is logged in, and loading and saving recipes.
*/

// Is the site connected to Supabase yet? (see config.js)
const accountsOn = SUPABASE_URL !== "" && SUPABASE_PUBLISHABLE_KEY !== "";
const db = accountsOn
  ? supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
  : null;

// Supabase logs people in by email, so each username gets a made-up address.
// No mail is ever sent to it. This must match the sign-up function.
function usernameToEmail(username) {
  return username.trim().toLowerCase() + "@recipebook.invalid";
}

// Gives back the logged-in user, or sends the visitor to the login page
async function requireLogin() {
  const { data } = await db.auth.getSession();
  if (!data.session) {
    window.location.replace("login.html");
    return new Promise(() => {}); // stop here while the page changes
  }
  return data.session.user;
}

// Puts the person's name on the banner, such as "Joey's Recipes"
function showOwner(user) {
  const title = user.user_metadata.username + "'s Recipes";
  document.querySelector(".site-name").textContent = title;
  document.title = title;
  return title;
}

async function logOut() {
  await db.auth.signOut({ scope: "local" });
  window.location.replace("login.html");
}

// ---------- Recipes ----------
// The database only ever hands back the logged-in person's own recipes.
// That rule is set in supabase/schema.sql.

async function loadRecipes() {
  const { data, error } = await db.from("recipes").select("*").order("created_at");
  if (error) throw error;
  return data;
}

async function loadRecipe(id) {
  // Ids look like 3f2a...-...; anything else can't be a saved recipe
  if (!/^[0-9a-f-]{36}$/i.test(id || "")) return null;
  const { data, error } = await db.from("recipes").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

// Runs one of our functions on Supabase, with an error message people can read
async function callFunction(name, body) {
  const { data, error } = await db.functions.invoke(name, { body });
  if (!error) return data;
  let message = "Something went wrong. Please try again.";
  try {
    message = (await error.context.json()).error || message;
  } catch {
    // The reply had no message in it, so keep the general one
  }
  throw new Error(message);
}

// Makes the card for one recipe: a link with its photo and name
function makeTile(recipe) {
  const tile = document.createElement("a");
  tile.className = "tile";
  tile.href = "recipe.html?id=" + encodeURIComponent(recipe.id);

  const name = document.createElement("h2");
  name.textContent = recipe.name;

  // The alt text is empty because the dish name is right below the photo
  tile.append(makePhoto(recipe, ""), name);
  return tile;
}

// ---------- My Kitchen and Grocery List ----------

// Gives back the person's saved ingredients, looked up by key
async function loadKitchen() {
  const { data, error } = await db.from("kitchen_items").select("*");
  if (error) throw error;
  return new Map(data.map((row) => [row.key, row]));
}

// Adds or updates ingredients. Every row must have the same set of fields.
async function saveKitchen(rows) {
  const { error } = await db.from("kitchen_items").upsert(rows, { onConflict: "user_id,key" });
  if (error) throw error;
}

// Makes one line with a checkbox. If saving fails, the box goes back to how it was.
function makeCheckItem(text, checked, save) {
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = checked;
  box.addEventListener("change", async () => {
    box.disabled = true;
    try {
      await save(box.checked);
    } catch {
      box.checked = !box.checked;
    }
    box.disabled = false;
  });
  const label = document.createElement("label");
  label.append(box, text);
  const line = document.createElement("li");
  line.append(label);
  return line;
}

// ---------- Photos ----------

// Shows a recipe's photo, or a plain tablecloth if it doesn't have one
function makePhoto(recipe, alt) {
  if (!recipe.photo) {
    const blank = document.createElement("div");
    blank.className = "no-photo";
    return blank;
  }
  const photo = document.createElement("img");
  photo.src = recipe.photo;
  photo.alt = alt;
  return photo;
}

// Shrinks a photo so it uploads and loads quickly
async function shrinkPhoto(file) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise((done, fail) =>
    canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error())), "image/jpeg", 0.85)
  );
}

// Uploads a photo to the person's own folder and gives back its web address
async function uploadPhoto(file, userId) {
  let small;
  try {
    small = await shrinkPhoto(file);
  } catch {
    throw new Error("That photo couldn't be read. Try a JPG or PNG.");
  }
  const path = userId + "/" + crypto.randomUUID() + ".jpg";
  const { error } = await db.storage
    .from("photos")
    .upload(path, small, { contentType: "image/jpeg" });
  if (error) throw new Error("The photo didn't upload. Please try again.");
  return db.storage.from("photos").getPublicUrl(path).data.publicUrl;
}

// Deletes an uploaded photo. Photos in the images folder are left alone.
async function removePhoto(address) {
  const path = (address || "").split("/public/photos/")[1];
  if (path) await db.storage.from("photos").remove([path]);
}

// ---------- Ingredients as text, for the edit box ----------
// One ingredient per line. A line ending in ":" is a heading, such as "Steak:".

function ingredientsToText(ingredients) {
  return ingredients
    .map((entry) =>
      typeof entry === "string"
        ? entry
        : [entry.heading && entry.heading + ":", ...entry.items].filter(Boolean).join("\n")
    )
    .join("\n");
}

function textToLines(text) {
  return text.split("\n").map((line) => line.trim()).filter(Boolean);
}

function textToIngredients(text) {
  const lines = textToLines(text);
  if (!lines.some((line) => line.endsWith(":"))) return lines;

  const groups = [];
  for (const line of lines) {
    if (line.endsWith(":")) {
      groups.push({ heading: line.slice(0, -1), items: [] });
    } else {
      if (groups.length === 0) groups.push({ heading: "", items: [] });
      groups[groups.length - 1].items.push(line);
    }
  }
  return groups;
}
