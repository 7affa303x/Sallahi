# تعليمات للعميل الذي يعمل على هذا المشروع

عند كل تعديل تنفذه:
- اكتب رسالة commit واضحة تبدأ بنوع التغيير بين قوسين، مثال:
  [feat] إضافة نظام حجز المواعيد
  [fix] إصلاح خطأ في تسجيل الدخول
  [refactor] إعادة تنظيم كود الحجز
  [docs] تحديث التوثيق
- اجعل الرسالة تشرح "ماذا" و"لماذا" بجملة أو جملتين، بالعربية أو الإنجليزية.
- لا تدفع أي تعديل مباشرة إلى main، اعمل دائمًا على فرع منفصل باسم وصفي (مثال: feat-booking-system).
- **الرفع على Vercel (production/preview/promote) فقط عند انتهاء المهمة** — لا تنشر أثناء التشخيص أو التجارب المتكررة؛ اختبر محلياً أولاً ثم ارفع مرة واحدة في النهاية.

## Cursor Cloud specific instructions

This is a single npm project (no workspaces): a Vite + React 19 + TypeScript PWA (`sallahi`) backed by Supabase. The update script runs `npm install` on startup; everything below must be started manually per session.

### Standard commands
Dev/lint/typecheck/test/build commands are in `package.json` scripts and `README.md` (`npm run dev` on port 3000, `npm run lint`, `npm run typecheck`, `npm run test:run`, `npm run build`, `npm run check`). Lint/typecheck/test/build need no backend.

### Running the app end-to-end (needs Supabase)
The app is unusable without Supabase: `src/supabase/client.ts` shows a setup screen unless `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` are valid. Use the local Supabase stack (Docker is preinstalled in the snapshot but nothing auto-starts):

1. Start Docker daemon (root): `sudo dockerd` (run in a background/tmux session), then make the socket usable: `sudo chmod 666 /var/run/docker.sock`. Docker 29 here uses `fuse-overlayfs` with the containerd-snapshotter disabled (`/etc/docker/daemon.json`) and iptables-legacy — do not change these or dockerd won't start.
2. Start the backend + apply migrations: `npx supabase start` (spins up Postgres/Auth/Storage/Realtime and runs `supabase/migrations/*`). Stop with `npx supabase stop`.
3. Create `.env` (gitignored) pointing at the local stack. The local anon key is the fixed Supabase demo key printed by `npx supabase start` / `npx supabase status`. Minimum:
   `VITE_SUPABASE_URL=http://127.0.0.1:54321` and `VITE_SUPABASE_ANON_KEY=<local anon key>`.
4. `npm run dev` → http://localhost:3000. Local Supabase Studio is at http://127.0.0.1:54323, Mailpit (email testing) at http://127.0.0.1:54324.

### Non-obvious gotchas
- Local signup works immediately: `supabase/config.toml` has `enable_confirmations = false`, so registering a user creates a session with no email step (a DB trigger auto-creates the `profiles` row).
- Empty/"failed to load salons list" on the home feed locally is expected, not a bug: there is no barber seed data, and the current Supabase CLI does NOT auto-grant `SELECT` to `anon`/`authenticated` on tables created by legacy migrations (see the `auto_expose_new_tables` note in `config.toml`). The hosted production project is unaffected. To exercise read flows locally, either add data via Studio while authenticated, or grant reads, e.g. `GRANT SELECT ON public.professionals TO anon, authenticated;`.
- `npm run dev` (plain Vite) does not serve `api/*` (Vercel Functions) or Supabase Edge Functions; the AI advisor degrades gracefully without them. Use `vercel dev` only if you need the `api/` routes.
- `@zxing/library` warns it wants Node ≥24 (Node 22 is installed); it's only a warning and does not block install/build.
