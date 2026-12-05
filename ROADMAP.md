# Den1mteN Space — Roadmap

## DONE
- **Infrastructure & Deployment:** Ubuntu Server, Nginx (reverse proxy, static serving, media fallback routing), PM2 process management.
- **Backend & Database:** Node.js, Express, PostgreSQL with SQL migrations, JWT authentication, role-based access (`user` / `admin`).
- **Music & Video Hub:** Music API, audio tracks & music videos playback, admin uploads (up to 1 GB), lyrics, Real Genius gallery, guest access & mobile layout.
- **Community & Social:** Member profiles, profile menu, likes, inline comments, activity points, badges, and achievements.
- **Modules & Pages:** Personal Notes (API & UI), Community Blog, Healthy lifestyle page, Anime catalog, Marketplace, Gifts, Polls, and eFootball tournament tables & forum.

## IN PROGRESS
- **Repository Hygiene & Modular Commits:** Incremental feature commits, `.gitignore` cleanup for `.bak*` files, and documentation sync.
- **Unified Admin Controls:** Consolidating moderation, uploads, and tournament management tools.

## TODO
- **User Settings:** Extended profile customization, password/email management, and notification preferences.
- **Automated Backups & CI/CD:** Scheduled PostgreSQL & `/var/lib/den1mten-uploads` backups and automated deployment pipeline.
- **Performance & Caching:** API response caching and media optimization for high-traffic pages.
