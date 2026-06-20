# CLAUDE.md

## Pia Lenong Purchasing System
System for purchasing and transaction documentation at Pia Lenong Jakarta. Built using Next.js 14+ (App Router) and Supabase.

---

## Commands
- Run development server: `npm run dev`
- Build production bundle: `npm run build`
- Start production server: `npm run start`
- Run linter checks: `npm run lint`

## Supabase Database Settings
- Apply schema: Execute `schema.sql` inside the Supabase SQL editor.
- Storage: Create a storage bucket named `transaction-proofs` with public read access.

## Environment Variables
Create `.env.local` containing:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-supabase-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET=transaction-proofs
```
*Note: If environment variables are missing, the system automatically falls back to Mock Offline mode (using localStorage) for demonstration and offline testing.*

## Syncing UI Components (design-taste-frontend skill)
Use the custom design sync skill to synchronize frontend code with the Claude Design system.

- List projects:
  Invoke `design-taste-frontend` with argument `"list_projects"`
- Sync to project:
  Invoke `design-taste-frontend` with argument `"--project <PROJECT_UUID>"`

## Code Style & Conventions
- **TypeScript**: Strictly typed components. Avoid `any` where possible.
- **Styling**: Tailwind CSS classes. Use the warm amber/stone theme for the brand.
- **Directory Structure**:
  - `src/app`: Page routes and layouts (Next.js App Router).
  - `src/components`: Reusable UI elements (dashboard shell, forms).
  - `src/lib`: Supabase and mock database helpers.
