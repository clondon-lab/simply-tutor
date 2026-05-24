# Simply Tutor

AI-powered math tutoring that solves problems the way your teacher taught them.

## Setup

1. **Clone and install**
   ```bash
   git clone <repo-url>
   cd simply-tutor
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   Fill in `.env` with your credentials:
   - `VITE_SUPABASE_URL` — your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` — your Supabase anon key
   - `VITE_ANTHROPIC_API_KEY` — your Anthropic API key

3. **Set up Supabase**
   - In the Supabase dashboard, go to **Authentication → Providers** and enable **Email** and **Google**
   - Run the SQL in `/supabase/schema.sql` in the Supabase SQL Editor
   - For Google OAuth: add your redirect URL (`http://localhost:5173` for dev) in **Authentication → URL Configuration → Redirect URLs**

4. **Run**
   ```bash
   npm run dev
   ```
   App runs at `http://localhost:5173`

## Deploying to Vercel

1. Push to GitHub
2. Import the repo in Vercel
3. Add all three env variables in **Vercel → Project Settings → Environment Variables**
4. Add your Vercel deployment URL to **Supabase → Authentication → URL Configuration → Redirect URLs**
5. Deploy

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS v3 |
| Auth & Database | Supabase (Auth + Postgres) |
| AI | Anthropic API (claude-sonnet-4-5) with vision |
| Routing | React Router v6 |
| Hosting | Vercel |

## Notes

- Daily usage limit: 10 image analyses per student per day (resets midnight UTC)
- Follow-up questions and alternative methods do not count against the limit
- Session history stores up to 20 problems in memory and clears on page refresh
- API keys are embedded in the client bundle (acceptable for this MVP; use a backend proxy for production)
