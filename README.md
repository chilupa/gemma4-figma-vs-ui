# Figma vs build

Little Next.js app for the Gemma 4 build track. You upload a **Figma frame export** and a **screenshot of what you actually shipped**, and **Gemma 4** (vision) through **OpenRouter** gives you back a JSON list of mismatches: spacing, type, color, that kind of thing.

## Quick start

1. Copy env and drop in your key

   ```bash
   cp .env.example .env.local
   ```

2. Add `OPENROUTER_API_KEY` in `.env.local` ([OpenRouter](https://openrouter.ai/)).

3. Install and run:

   ```bash
   npm install
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000), pick both images, hit **Run check**.

## Model choice

Default is `google/gemma-4-31b-it` (dense multimodal Gemma 4 on OpenRouter). Swap with `OPENROUTER_MODEL` if you want, e.g. `google/gemma-4-26b-a4b-it` (MoE) for a different speed/cost vibe.

### Why Gemma 4
Comparing two screenshots is real multimodal work (layout, color, type). A text-only model never sees the pixels.

## Limits

- About **6MB per image** on the server (bump in `app/api/analyze/route.ts` if you need more).
- Serverless hosts often cap body size; giant @2x PNGs might need a quick resize before upload.

## License

MIT
