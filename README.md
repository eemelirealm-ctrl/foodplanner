# Viikon ruoat – Weekly Meals

Installable web app (PWA) for weekly meal plans, recipes and shopping lists. Finnish & English.

- Weekly plan Monday–Sunday: breakfast, lunch, dinner and optional snack
- Dinners make 2 portions; the second becomes next day's lunch (Sunday's goes to next Monday)
- Usual breakfast (default: Greek yogurt, berries & granola) with 0–3 variety breakfasts a week (quick toggle on the week view; weekends first)
- Swap any meal (ranked alternatives), favourites (planned more often), "don't suggest again"
- Pantry: items at home are left off the shopping list and favoured by the planner
- Shopping list grouped by store section, with pack suggestions, check-off and copy-to-clipboard
- Two shopping trips: a weekend trip (Mon–Wed fresh food + all long-life items) and a midweek trip for the rest; split day adjustable
- Approximate protein per serving and per day
- All data stays on the device (localStorage); export/import JSON in Settings

No API keys or backend needed: 177 recipes ship with the app in `src/data/recipes`
(20 breakfasts, 12 lunches, 101 dinners, 44 snacks). Where Valio has a matching
classic recipe, it is linked (links verified to exist).

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # vitest: recipe data validation + planner rules
npm run build    # production build in dist/
```

## Structure

- `src/domain` – types, planner, shopping list, unit conversion (no UI)
- `src/data` – ingredient catalog and recipe library
- `src/state` – storage boundary (`StateStorage`), swap for a backend later for household sharing
- `src/ui` – views

## Adding recipes

Add to the relevant file in `src/data/recipes/`. Use ingredient ids from
`src/data/ingredients.ts`. Dinners must have `servings: 2`. Run `npm test` – it
validates ids, translations, times and protein plausibility.
