/*
  Example recipes. Someone with a new account can copy these into their list
  to see how a recipe looks. This file is public, so keep private recipes out.
  Everyone's own recipes are saved in Supabase, not here, and are added with
  the "Add new recipe" button.

  THINGS TO WATCH IF YOU EDIT THESE:
  - Every id must be different. Use lowercase letters, numbers and dashes only.
  - Text goes inside "double quotes", with a comma after each item.
  - photo can be left empty (""), which shows a tablecloth instead.
  - Don't delete or rename the example pictures in the "images" folder. Friends'
    copies of these recipes use them.
*/

const recipes = [
  {
    id: "cheesy-scrambled-eggs",
    name: "Cheesy Scrambled Eggs",
    photo: "images/example-eggs.svg",
    details: "Serves 1 · 10 minutes",
    ingredients: [
      "3 eggs",
      "1 tablespoon milk",
      "1 tablespoon butter",
      "1/4 cup shredded cheddar",
      "Salt and black pepper, to taste",
    ],
    steps: [
      "Whisk the eggs and milk in a bowl.",
      "Melt the butter in a nonstick pan over medium-low heat.",
      "Pour in the eggs and stir slowly until almost set, 2 to 4 minutes.",
      "Stir in the cheddar and cook until the eggs are set and the cheese melts.",
      "Season with salt and pepper, and serve.",
    ],
    tip: "Serve on buttered toast to make it a bigger meal.",
  },

  {
    id: "garlic-butter-spaghetti",
    name: "Garlic Butter Spaghetti",
    photo: "images/example-spaghetti.svg",
    details: "Serves 2 · 20 minutes",
    ingredients: [
      "8 oz spaghetti",
      "4 tablespoons butter",
      "3 garlic cloves, minced",
      "1/2 cup grated Parmesan",
      "Salt and black pepper, to taste",
    ],
    steps: [
      "Cook the spaghetti in salted water following the package directions.",
      "Save 1/2 cup of the pasta water, then drain.",
      "Melt the butter in the same pot over medium-low heat. Cook the garlic for 1 minute.",
      "Add the spaghetti, the Parmesan and a splash of the pasta water. Toss until glossy.",
      "Season with salt and pepper, and serve.",
    ],
    tip: "Add cooked chicken or shrimp for extra protein.",
  },
];
