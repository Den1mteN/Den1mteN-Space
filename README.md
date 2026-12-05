# Den1mteN Space

Personal multimedia & community web platform hosted at [den1mten.pp.ua](https://den1mten.pp.ua).

## Features
- **Music & Video Hub:** Audio tracks, music videos (up to 1 GB uploads for admin), lyrics, and Real Genius gallery.
- **Community & Profiles:** JWT authentication, role-based access (`user` / `admin`), member profiles, badges, achievements, and activity points.
- **Interactive Modules:** Blog with inline comments, personal Notes, Anime catalog, Marketplace, Gifts, Polls, and eFootball tournament tables/forum.

## Tech Stack
- **Server & Proxy:** Ubuntu, Nginx (reverse proxy, static serving, media fallback routing), PM2
- **Backend:** Node.js, Express, Multer, JWT
- **Database:** PostgreSQL (with SQL migrations)
- **Frontend:** Vanilla HTML5, CSS3 (responsive desktop & mobile layouts), JavaScript (ES6+)

## Architecture Overview
- `frontend/` — Static pages, modular stylesheets, and client-side scripts deployed to `/var/www/myproject`.
- `backend/` — REST API server (`server.js`), controllers, route modules, points/auth libraries, and SQL migrations.
- **Media Storage:** User-uploaded media is stored outside the deployment directory (`/var/lib/den1mten-uploads`) and served directly via Nginx location rules.

## Author
**Den1mteN** (a.k.a. **Lil Ahil**)
