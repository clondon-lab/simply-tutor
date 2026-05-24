# Product Requirements Document: Simply Tutor

**Version:** 1.2  
**Status:** Draft  
**Prepared for:** Claude Code  

---

## 1. Product Overview

### 1.1 Vision

Simply Tutor is a web application that allows high school math students to photograph any math problem, optionally attach their class notes, and receive an instant AI-powered explanation — solved the way their teacher taught them, at the right complexity level, automatically.

### 1.2 Problem Statement

High school students get stuck on math problems outside of school hours. Generic online solutions often use methods the student hasn't learned yet, creating more confusion. Simply Tutor solves both problems: snap a photo, attach your class notes, and get an explanation that matches how your teacher actually taught it.

### 1.3 Target Users

- High school students (grades 9–12) across all skill levels
- Deployment context: a specific classroom or school (small group)
- No teacher-facing dashboard required for MVP

---

## 2. Authentication

### 2.1 Overview

Authentication is handled entirely by Supabase Auth. Students must be logged in to use the app. No anonymous usage is permitted.

### 2.2 Sign-Up / Login Methods

- **Email and password** — standard Supabase email/password auth with email confirmation
- **Google Sign-In** — OAuth via Supabase's Google provider

Both methods land the student on the same main app interface after authentication.

### 2.3 Auth Flow

**New student (email/password):**
1. Student visits the app and sees the login screen
2. Clicks "Sign up"
3. Enters name, email, and password
4. Receives a confirmation email (Supabase handles this)
5. Clicks the confirmation link → redirected to the app, now logged in

**New student (Google):**
1. Student clicks "Continue with Google"
2. Google OAuth popup completes
3. Supabase creates the account automatically
4. Student is redirected to the app, logged in

**Returning student:**
1. Enters email + password, or clicks "Continue with Google"
2. Redirected to the main app

**Session persistence:** Use Supabase's default session persistence so students remain logged in across page refreshes and browser restarts until they explicitly log out.

### 2.4 Auth UI Requirements

The login/signup screen must:
- Be the only thing visible to unauthenticated users (all app routes redirect here)
- Show the Simply Tutor logo and tagline
- Have clearly separated "Log In" and "Sign Up" tabs
- Include a "Continue with Google" button above a divider line reading "or"
- Show inline validation errors (e.g., "That email is already registered", "Password must be at least 8 characters")
- Include a "Forgot password?" link that triggers Supabase's password reset email
- Be fully responsive (mobile and desktop)

### 2.5 Supabase Auth Configuration

In `src/lib/supabase.js`:

```javascript
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.REACT_APP_SUPABASE_URL,
  process.env.REACT_APP_SUPABASE_ANON_KEY
);
```

Required `.env` variables:
```
REACT_APP_SUPABASE_URL=your_supabase_project_url
REACT_APP_SUPABASE_ANON_KEY=your_supabase_anon_key
REACT_APP_ANTHROPIC_API_KEY=your_anthropic_api_key
```

### 2.6 Route Protection

Use a `ProtectedRoute` wrapper component. Any unauthenticated attempt to access `/app` or any sub-route redirects to `/login`.

```javascript
// src/components/ProtectedRoute.jsx
const ProtectedRoute = ({ children }) => {
  const { session } = useAuth();
  return session ? children : <Navigate to="/login" replace />;
};
```

### 2.7 User Profile Table (Supabase)

When a new user signs up, create a row in the `profiles` table:

```sql
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  email text,
  created_at timestamp with time zone default now()
);

-- Automatically create profile on signup
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, full_name, email)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.email
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();
```

---

## 3. Usage Limits

### 3.1 Daily Limit

Each authenticated student is limited to **10 image analyses per calendar day** (resets at midnight UTC).

Follow-up questions and alternative method requests do NOT count against this limit — only the initial image upload and analysis does.

### 3.2 Enforcement (Supabase)

Track usage in a `daily_usage` table:

```sql
create table daily_usage (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  usage_date date not null default current_date,
  analysis_count integer not null default 0,
  unique (user_id, usage_date)
);

-- Row-level security: users can only read/update their own rows
alter table daily_usage enable row level security;

create policy "Users can view own usage"
  on daily_usage for select
  using (auth.uid() = user_id);

create policy "Users can update own usage"
  on daily_usage for update
  using (auth.uid() = user_id);

create policy "Users can insert own usage"
  on daily_usage for insert
  with check (auth.uid() = user_id);
```

### 3.3 Usage Check Flow

Before every image analysis:

1. Query `daily_usage` for `user_id = current user` and `usage_date = today`
2. If no row exists, create one with `analysis_count = 0`
3. If `analysis_count >= 10`, block the analysis and show the limit message
4. If `analysis_count < 10`, proceed with analysis, then increment `analysis_count` by 1

```javascript
// src/hooks/useUsageLimit.js
export async function checkAndIncrementUsage(userId) {
  const today = new Date().toISOString().split('T')[0];

  // Upsert today's row
  const { data, error } = await supabase
    .from('daily_usage')
    .upsert(
      { user_id: userId, usage_date: today, analysis_count: 0 },
      { onConflict: 'user_id,usage_date', ignoreDuplicates: true }
    )
    .select()
    .single();

  // Get current count
  const { data: usage } = await supabase
    .from('daily_usage')
    .select('analysis_count')
    .eq('user_id', userId)
    .eq('usage_date', today)
    .single();

  if (usage.analysis_count >= 10) {
    return { allowed: false, remaining: 0 };
  }

  // Increment
  await supabase
    .from('daily_usage')
    .update({ analysis_count: usage.analysis_count + 1 })
    .eq('user_id', userId)
    .eq('usage_date', today);

  return { allowed: true, remaining: 10 - (usage.analysis_count + 1) };
}
```

### 3.4 Usage Counter UI

- Display "X of 10 analyses remaining today" persistently in the top navigation bar when logged in
- Counter updates in real time after each analysis
- When limit is reached: upload zone is replaced with a friendly message card — "You've used all 10 analyses for today. Your limit resets at midnight. Keep your notes handy for tomorrow!"
- History remains fully browsable even when the limit is reached

---

## 4. Class Notes & Practice Problem Input

### 4.1 Overview

Before submitting a photo for analysis, students can optionally attach two types of context that the AI will use to tailor its explanation:

- **Class Notes** — how the teacher explained this concept or method
- **Practice Problem** — a worked example from class that shows the expected solution style

Both fields are optional. If provided, the AI must solve the problem using the method and style described, not just its default approach.

### 4.2 UI Placement

The notes input appears between the image preview and the "Analyze Problem" button. It is collapsed by default and expanded via a toggle.

Layout:
```
[ Image Preview ]

  ▼ Add your class notes (optional)
  ┌─────────────────────────────────────────────┐
  │ Class Notes                                  │
  │ e.g. "Ms. Smith said to always factor first  │
  │ before using the quadratic formula"          │
  │                                              │
  │                              0 / 500 chars   │
  └─────────────────────────────────────────────┘
  ┌─────────────────────────────────────────────┐
  │ Practice Problem from Class                  │
  │ e.g. "Solve x² + 5x + 6 = 0               │
  │ Step 1: Factor → (x+2)(x+3) = 0           │
  │ Step 2: x = -2 or x = -3"                  │
  │                                              │
  │                             0 / 1000 chars  │
  └─────────────────────────────────────────────┘

[ Analyze Problem ]
```

### 4.3 Field Specifications

| Field | Label | Placeholder | Max Length | Required |
|---|---|---|---|---|
| Class Notes | "Class Notes" | "Paste your teacher's notes or describe how your class solves this type of problem…" | 500 characters | No |
| Practice Problem | "Practice Problem from Class" | "Paste a worked example from your notes or textbook, including the steps shown…" | 1000 characters | No |

- Both are multiline `<textarea>` elements
- Character count displayed live (bottom-right of each field)
- The collapse toggle label changes to "▲ Hide class notes" when expanded
- If either field has content when collapsed, the toggle label reads "▼ Class notes added ✓" so the student knows context is attached

### 4.4 Persistence

Class notes and practice problem text are **not** saved to Supabase. They are per-problem, in-component state only. Students re-enter them each time, which keeps the feature lightweight and avoids storing potentially sensitive academic content.

They are, however, saved to the in-memory session history item for that problem, so the student can see what notes they attached when reviewing history within the same session.

---

## 5. Core Features

### 5.1 Image Upload & Problem Detection

- Students upload a photo from their camera roll or file system, or capture directly with their device camera (mobile)
- Accepted formats: JPG, PNG, HEIC, WebP
- Max file size: 10MB
- Usage limit is checked before the API call is made (see Section 3.3)

### 5.2 AI-Powered Problem Analysis

The AI (Claude via Anthropic API with vision) will:

1. Identify and restate the problem from the image
2. Classify the problem type and infer difficulty (Foundational / Intermediate / Advanced)
3. **If class notes are provided:** solve the problem using the method described, explicitly referencing the student's notes
4. **If a practice problem is provided:** mirror the solution style and format of that example
5. **If neither is provided:** use the clearest standard method appropriate to the inferred difficulty level
6. Provide a full step-by-step solution with every step explained
7. Offer a general strategy for this problem type
8. Flag common mistakes

### 5.3 Alternative Solution Strategies (Student-Triggered)

- After the primary solution is shown, a button reads: "Show me another way to solve this"
- Clicking it makes a second API call for an alternative method
- Alternative is displayed in a visually distinct card labeled "Alternative Method: [Name]"
- If class notes were attached, the alternative should still respect those notes but show a different valid approach
- Up to 2 alternatives per problem
- If no meaningful alternative exists, the AI says so honestly and offers a different way to verify the answer

### 5.4 Follow-Up Questions

- Students can type follow-up questions after receiving an explanation
- Full conversation history (image + notes + prior exchange) is passed with each follow-up
- Responses appended in a chat-style thread below the analysis
- No re-upload required
- Follow-ups do not count against the daily analysis limit

### 5.5 Session History

- Each analysis saved to in-memory session history
- Stores: image thumbnail, problem type, difficulty level, class notes used, full parsed response, follow-up thread
- Students can click any history item to restore the full view
- Max 20 items per session; history clears on page refresh
- Browsable even after the daily limit is reached

---

## 6. Technical Architecture

### 6.1 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React (functional components + hooks) |
| Styling | Tailwind CSS |
| Auth & Database | Supabase (Auth + Postgres) |
| AI | Anthropic API (`claude-sonnet-4-20250514`) with vision |
| State Management | React useState / useReducer + Supabase client |
| Image Handling | Browser FileReader API (base64 encoding) |
| Routing | React Router v6 |
| Hosting | Vercel (recommended) |

### 6.2 Anthropic API Call

```javascript
const response = await fetch("https://api.anthropic.com/v1/messages", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-api-key": process.env.REACT_APP_ANTHROPIC_API_KEY,
    "anthropic-version": "2023-06-01"
  },
  body: JSON.stringify({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2000,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: "image/jpeg",
              data: base64ImageData
            }
          },
          {
            type: "text",
            text: buildPrompt(classNotes, practiceExample)
          }
        ]
      }
    ]
  })
});
```

### 6.3 Image Encoding

```javascript
const toBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result.split(",")[1]);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});
```

---

## 7. Application File Structure

```
simply-tutor/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── auth/
│   │   │   ├── LoginPage.jsx          # Login + signup tabs, Google button
│   │   │   ├── AuthForm.jsx           # Shared email/password form
│   │   │   └── ProtectedRoute.jsx     # Redirects unauthenticated users
│   │   ├── app/
│   │   │   ├── UploadZone.jsx         # Drag-and-drop + file picker + camera
│   │   │   ├── ImagePreview.jsx       # Shows image before submission
│   │   │   ├── ClassNotesInput.jsx    # Collapsible notes + practice textarea
│   │   │   ├── AnalysisResult.jsx     # Structured AI explanation display
│   │   │   ├── DifficultyBadge.jsx    # Color-coded level badge
│   │   │   ├── AlternativeMethod.jsx  # Alt strategy card
│   │   │   ├── FollowUpChat.jsx       # Follow-up thread
│   │   │   ├── SessionHistory.jsx     # Sidebar / drawer
│   │   │   ├── UsageCounter.jsx       # "X of 10 remaining" in nav
│   │   │   ├── LoadingSpinner.jsx
│   │   │   └── ErrorMessage.jsx
│   │   └── layout/
│   │       ├── NavBar.jsx             # Logo, usage counter, logout
│   │       └── Sidebar.jsx            # Session history wrapper
│   ├── hooks/
│   │   ├── useAuth.js                 # Supabase session + user state
│   │   ├── useImageUpload.js          # File validation, base64 conversion
│   │   ├── useAIAnalysis.js           # Initial analysis API call
│   │   ├── useAlternative.js          # Alternative method API call
│   │   ├── useUsageLimit.js           # Check + increment daily usage
│   │   └── useSession.js              # In-memory session history
│   ├── lib/
│   │   └── supabase.js                # Supabase client init
│   ├── utils/
│   │   ├── prompts.js                 # All prompt-building functions
│   │   └── formatResponse.js          # Parse AI response into sections
│   ├── App.jsx                        # Routes: /login, /app
│   └── index.js
├── .env                               # All keys (gitignored)
├── .env.example                       # Safe to commit
├── .gitignore
├── package.json
└── tailwind.config.js
```

---

## 8. AI Prompt Design

### 8.1 Primary Analysis Prompt

In `src/utils/prompts.js`, build the prompt dynamically based on whether notes are provided:

```javascript
export function buildAnalysisPrompt(classNotes, practiceExample) {
  const notesSection = classNotes?.trim()
    ? `\nCLASS NOTES FROM STUDENT:\n"${classNotes.trim()}"\n`
    : '';

  const exampleSection = practiceExample?.trim()
    ? `\nPRACTICE PROBLEM FROM CLASS (mirror this solution style):\n"${practiceExample.trim()}"\n`
    : '';

  const notesInstruction = (classNotes || practiceExample)
    ? `IMPORTANT: The student has provided class notes and/or a worked example above.
You MUST solve the problem using the method described in those notes.
Explicitly reference the student's notes (e.g., "Just like your teacher showed, we start by...").
If the notes describe a specific sequence of steps, follow that sequence.
Do not introduce methods not mentioned in the notes unless the notes are insufficient to solve the problem.`
    : `No class notes provided. Use the clearest standard method appropriate to the difficulty level.`;

  return `You are Simply Tutor, a patient and encouraging math tutor for high school students.
A student has uploaded a photo of a math problem.
${notesSection}${exampleSection}
${notesInstruction}

First, assess the difficulty of the problem:
- FOUNDATIONAL: Pre-algebra, basic algebra, basic geometry, fractions, percentages
- INTERMEDIATE: Systems of equations, quadratics, trigonometry, polynomials, probability
- ADVANCED: Pre-calculus, calculus, AP Statistics, proofs, complex functions

Then respond using EXACTLY this structure, with each label on its own line:

PROBLEM_IDENTIFIED:
[Restate the math problem clearly in text, exactly as it appears in the image]

PROBLEM_TYPE:
[Category and difficulty, e.g., "Quadratic Equation — Intermediate"]

DIFFICULTY_LEVEL:
[One word only: FOUNDATIONAL, INTERMEDIATE, or ADVANCED]

CONCEPT_EXPLANATION:
[2–3 sentences explaining what this type of problem is.
FOUNDATIONAL: Plain language, everyday analogies, no jargon.
INTERMEDIATE: Standard math language, assume algebra fluency.
ADVANCED: Precise mathematical language, focus on reasoning.]

STEP_BY_STEP_SOLUTION:
[Number each step. Show all work. Explain WHY each step is taken.
If class notes were provided, reference them explicitly and follow that method.
FOUNDATIONAL: Explain every micro-step, encouraging tone, no skipping.
INTERMEDIATE: Standard pacing, explain reasoning at each step.
ADVANCED: Focus on mathematical reasoning, edge cases, not just mechanics.]

FINAL_ANSWER:
[State the final answer clearly, with units if applicable]

GENERAL_STRATEGY:
[3–5 bullet points for solving this problem TYPE in the future.
If a specific class method was used, frame the strategy around that method.]

COMMON_MISTAKES:
[2–3 bullets on mistakes students commonly make on this problem type]

Tone: always encouraging, never condescending. The student wants to learn.
If the image contains no math problem, respond with PROBLEM_IDENTIFIED: "No math problem detected" and nothing else.
If the image is too blurry, respond with PROBLEM_IDENTIFIED: "Image unclear — please try a clearer photo" and nothing else.`;
}
```

### 8.2 Alternative Method Prompt

```javascript
export function buildAlternativePrompt(classNotes) {
  const notesContext = classNotes?.trim()
    ? `The student's class uses this method: "${classNotes.trim()}". The alternative should still be valid for this student, even if it differs from the class method.`
    : '';

  return `The student has already seen one solution method for this problem.
${notesContext}
Explain a genuinely different approach to solve the same problem.

If a meaningful alternative exists:
- Label it clearly (e.g., "Alternative Method: Completing the Square")
- Walk through it step by step at the same difficulty level as the first explanation
- At the end, note when a student might prefer this method over the primary one

If no meaningful alternative exists:
- Say so honestly in 1–2 sentences
- Offer a different way to verify or check the answer instead

Do not repeat the original solution method.`;
}
```

### 8.3 Follow-Up Prompt Structure

```javascript
// Pass full conversation history including image and notes
messages: [
  {
    role: "user",
    content: [
      imageBlock,
      { type: "text", text: buildAnalysisPrompt(classNotes, practiceExample) }
    ]
  },
  { role: "assistant", content: originalAIResponse },
  // Any prior follow-ups...
  { role: "user", content: studentFollowUpQuestion }
]
```

---

## 9. Response Parsing

In `src/utils/formatResponse.js`:

```javascript
export function parseAIResponse(rawText) {
  const sections = [
    "PROBLEM_IDENTIFIED",
    "PROBLEM_TYPE",
    "DIFFICULTY_LEVEL",
    "CONCEPT_EXPLANATION",
    "STEP_BY_STEP_SOLUTION",
    "FINAL_ANSWER",
    "GENERAL_STRATEGY",
    "COMMON_MISTAKES"
  ];

  const result = {};
  sections.forEach((section, i) => {
    const start = rawText.indexOf(`${section}:`);
    const end = i < sections.length - 1
      ? rawText.indexOf(`${sections[i + 1]}:`)
      : rawText.length;
    if (start !== -1) {
      result[section] = rawText.slice(start + section.length + 1, end).trim();
    }
  });
  return result;
}

export function getDifficultyColor(level) {
  return {
    FOUNDATIONAL: "bg-green-100 text-green-800",
    INTERMEDIATE: "bg-yellow-100 text-yellow-800",
    ADVANCED: "bg-purple-100 text-purple-800"
  }[level] ?? "bg-gray-100 text-gray-800";
}
```

---

## 10. Database Schema (Supabase)

```sql
-- Profiles (auto-created on signup via trigger)
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  email text,
  created_at timestamp with time zone default now()
);

-- Daily usage tracking
create table daily_usage (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  usage_date date not null default current_date,
  analysis_count integer not null default 0,
  unique (user_id, usage_date)
);

-- Row-level security
alter table profiles enable row level security;
alter table daily_usage enable row level security;

create policy "Users can view own profile"
  on profiles for select using (auth.uid() = id);

create policy "Users can view own usage"
  on daily_usage for select using (auth.uid() = user_id);

create policy "Users can insert own usage"
  on daily_usage for insert with check (auth.uid() = user_id);

create policy "Users can update own usage"
  on daily_usage for update using (auth.uid() = user_id);
```

---

## 11. UI/UX Specification

### 11.1 Layout

**Unauthenticated:** Full-screen login/signup page only. No app content visible.

**Authenticated:** Two-column layout on desktop, single-column on mobile.
- **Top nav:** Simply Tutor logo (left), usage counter "X of 10 remaining today" (center), user avatar + logout (right)
- **Left column (30%):** Session history sidebar (slide-in drawer on mobile)
- **Right column (70%):** Main workspace — upload, notes input, results, follow-up chat

### 11.2 Color Palette

| Purpose | Value |
|---|---|
| Primary brand | `#4F46E5` (indigo-600) |
| Page background | `#F9FAFB` (gray-50) |
| Card background | `#FFFFFF` |
| Final answer highlight | `#ECFDF5` (green-50) |
| Alternative method card | `#EEF2FF` (indigo-50) with left border `#4F46E5` |
| Class notes attached indicator | `#F0FDF4` (green-50) |
| Error background | `#FEF2F2` (red-50) |
| Foundational badge | green-100 / green-800 |
| Intermediate badge | yellow-100 / yellow-800 |
| Advanced badge | purple-100 / purple-800 |
| Text primary | `#111827` (gray-900) |
| Text secondary | `#6B7280` (gray-500) |

### 11.3 UI States

**State 1 — Login screen**
- Simply Tutor logo and tagline centered
- "Continue with Google" button (full width, Google icon)
- Divider: "or"
- Tab switcher: "Log In" / "Sign Up"
- Email + password fields
- Submit button
- "Forgot password?" link (login tab only)
- Inline validation errors

**State 2 — Empty (logged in, no upload)**
- Centered upload zone with dashed border
- "Upload a photo of your math problem"
- "Supports JPG, PNG, HEIC, WebP • Max 10MB"
- Usage counter in nav

**State 3 — Image selected**
- Image preview shown
- Collapsible class notes section below preview (collapsed by default)
- "Analyze Problem" CTA button
- "Choose a different photo" link

**State 4 — Loading**
- Image preview remains visible
- Spinner with rotating messages: "Reading your problem…", "Working through the steps…", "Almost ready…"
- CTA button disabled

**State 5 — Results**
- Difficulty badge below problem type
- If class notes were used: small banner "✓ Solved using your class notes" in green-50
- Each response section in labeled cards
- Step-by-step with alternating row backgrounds
- Final answer in green card
- "Show me another way to solve this" button (indigo outline)
- Follow-up input below results
- "Try another problem" button in nav

**State 6 — Alternative Method shown**
- Alternative in indigo-50 card with left border accent
- Labeled "Alternative Method: [Name]"
- Second "Show me another way" button if only 1 alternative shown; hidden after 2

**State 7 — Limit Reached**
- Upload zone replaced with message card: "You've used all 10 analyses for today. Your limit resets at midnight. Keep your notes handy for tomorrow!"
- History remains browsable
- "Show me another way" and follow-up questions still work for existing analyses

**State 8 — Error**
- Friendly error message card, never raw error text
- Retry button
- Contextual suggestion based on error type

### 11.4 Mobile Specifics

- File input: `capture="environment"` for direct camera on iOS/Android
- Minimum 16px font on inputs (prevent iOS auto-zoom)
- Follow-up input fixed to bottom of viewport
- Session history in slide-in drawer (hamburger icon, top-left)
- Class notes section stacks vertically below image preview

---

## 12. Error Handling

| Scenario | User-Facing Message |
|---|---|
| Not logged in | Redirect to login page |
| Login failed (wrong password) | "Incorrect email or password. Please try again." |
| Login failed (unconfirmed email) | "Please confirm your email before logging in. Check your inbox." |
| Google OAuth error | "Google sign-in failed. Please try again or use email instead." |
| Daily limit reached | Replace upload zone with limit message (State 7) |
| File too large | "That photo is too large. Please use an image under 10MB." |
| Unsupported file type | "Please upload a JPG, PNG, HEIC, or WebP image." |
| No image selected | "Please upload a photo first." |
| No math problem detected | Show PROBLEM_IDENTIFIED message gracefully; hide all other sections |
| Image unreadable | Show PROBLEM_IDENTIFIED message; prompt to retake photo |
| API rate limit (429) | "Simply Tutor is busy right now. Please wait a moment and try again." |
| API error (500) | "Something went wrong. Please try again." |
| Supabase connection error | "Couldn't connect to the server. Check your internet connection." |

---

## 13. State Shape

### Session Item

```javascript
{
  id: crypto.randomUUID(),
  timestamp: Date.now(),
  imagePreviewUrl: URL.createObjectURL(file),
  base64Image: base64String,
  mediaType: "image/jpeg",
  classNotes: "",            // text entered by student, or ""
  practiceExample: "",       // text entered by student, or ""
  parsedResponse: {
    PROBLEM_IDENTIFIED: "",
    PROBLEM_TYPE: "",
    DIFFICULTY_LEVEL: "FOUNDATIONAL" | "INTERMEDIATE" | "ADVANCED",
    CONCEPT_EXPLANATION: "",
    STEP_BY_STEP_SOLUTION: "",
    FINAL_ANSWER: "",
    GENERAL_STRATEGY: "",
    COMMON_MISTAKES: ""
  },
  alternatives: [],          // up to 2 raw AI response strings
  followUpMessages: [
    { role: "user" | "assistant", content: "" }
  ]
}
```

### App-Level State

```javascript
{
  user: null,                // Supabase user object
  session: null,             // Supabase session object
  sessions: [],              // in-memory history, max 20
  activeSessionId: null,
  analysesRemaining: 10,     // fetched from Supabase on login, updated after each analysis
  isLoading: false,
  error: null
}
```

---

## 14. Accessibility Requirements

- All uploaded images must have `alt` text set to the PROBLEM_IDENTIFIED value after analysis
- Color contrast meets WCAG AA (4.5:1 for body text)
- All interactive elements keyboard-navigable with visible focus rings
- Difficulty badges use text labels, not color alone
- Loading state uses `aria-live="polite"`
- Error messages associated via `aria-describedby`
- Login form inputs have proper `label` associations and `autocomplete` attributes

---

## 15. Environment Setup

`.env.example`:
```
REACT_APP_SUPABASE_URL=
REACT_APP_SUPABASE_ANON_KEY=
REACT_APP_ANTHROPIC_API_KEY=
```

`README.md` setup section:
```
# Simply Tutor — Setup

1. Clone the repo: git clone ...
2. npm install
3. cp .env.example .env
4. Fill in .env with your Supabase project URL, anon key, and Anthropic API key
5. In Supabase dashboard:
   a. Enable Email and Google auth providers
   b. Run the SQL in /supabase/schema.sql to create tables and policies
   c. Enable Google OAuth and add your redirect URL
6. npm start → http://localhost:3000

## Deploying to Vercel
1. Push to GitHub
2. Import repo in Vercel
3. Add all three env variables in Vercel project settings
4. Add your Vercel deployment URL to Supabase Auth → URL Configuration → Redirect URLs
5. Deploy
```

Include a `/supabase/schema.sql` file with all table creation and policy SQL from Section 10.

---

## 16. MVP Scope

**In scope:**
- Email/password and Google sign-in via Supabase Auth
- Protected routes (unauthenticated users see only login screen)
- Per-student daily usage limit (10 analyses/day) enforced via Supabase
- Image upload and mobile camera capture
- Optional class notes and practice example input per problem
- AI explanation that follows the student's class notes when provided
- Adaptive explanation depth based on inferred problem difficulty
- Student-triggered alternative solution methods (up to 2 per problem)
- Follow-up question chat (in context, unlimited per problem)
- Session history (in-memory, current session, max 20 items)
- Responsive design — desktop and mobile
- Full error handling for all failure states

**Out of scope for MVP:**
- Teacher dashboard or class management
- Persistent problem history across sessions (no problem history table)
- Saving class notes to a profile for reuse
- LaTeX / MathJax rendering
- Practice problem generation
- Push notifications for limit resets
- Offline mode
- Multi-language support

---

## 17. Definition of Done

The build is complete when:

- Unauthenticated users are redirected to the login page and cannot access any app content
- Email/password signup, login, and password reset all work end-to-end
- Google sign-in works and creates a Supabase profile automatically
- Usage counter accurately reflects analyses remaining, fetched from Supabase on login
- Counter decrements in real time after each analysis and blocks further analysis at 0
- Class notes and practice example fields appear, collapse cleanly, and are passed to the AI when filled in
- AI responses referencing class notes explicitly mention the student's method (e.g., "As your teacher showed...")
- Difficulty badge correctly reflects FOUNDATIONAL / INTERMEDIATE / ADVANCED
- "Show me another way" surfaces a genuinely different method or honest explanation of why none exists
- Follow-up questions maintain full conversation context without re-uploading
- Session history stores and restores up to 20 problems correctly within a session
- All error states display friendly messages — no raw errors or Supabase error codes shown to students
- App is fully functional on iPhone Safari and Android Chrome
- API key and Supabase keys are not exposed in committed source code

---

*End of PRD — Simply Tutor v1.2*
