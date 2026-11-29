# 🏡 Rentio

Rentio is a web application built for property exploration and management, focusing on rental and sale listings with an emphasis on clarity, speed, and refined visual polish. More than a standard listing board, the experience is structured around clean navigation, transparent property details, and practical workflows for both prospective tenants/buyers and owners.

Inspired by minimalist interfaces and iOS-inspired design principles, Rentio pairs glassmorphism surfaces, smooth transitions, and theme-aware accents with interactive map exploration across Montevideo and real-time cloud persistence.

The project was created as a frontend and UI/UX design application combining responsive interface craft, state synchronization, and modern web technologies.


## ✨ Features

- 🏢 Property listings for rent and sale with pricing, common expenses, guarantees, and amenities
- 🔍 Detailed property view with photo carousels, neighborhood context, and community notes
- 🗺️ Interactive Montevideo map powered by Leaflet and OpenStreetMap with photo pins and split desktop layout
- ✏️ Owner editing experience with live updates, device photo uploads, and safe deletion confirmation
- 🌗 Light and dark mode support with custom theme-aware accent variables
- 💬 Direct chat and contact workflows tied to each listing
- 📱 Fully responsive layout across mobile and desktop screens
- ⚡ Fast navigation with automatic scroll-to-top on view changes and hidden mobile scrollbars


## 🧰 Tech Stack

- React (TypeScript)
- Tailwind CSS
- Supabase (Auth, Database, Storage)
- Leaflet & OpenStreetMap
- Vite


## 🎨 Design Philosophy

The interface reflects Rentio's focus on clarity and effortless browsing through:

- Clean, minimalist layouts with generous spacing
- Glassmorphism surfaces and subtle depth
- Theme-aware accent tokens across light and dark modes
- Responsive desktop split views and mobile-first ergonomics
- Fluid microinteractions and transitions that keep focus on the property
- Scannable information hierarchy without visual clutter


## ⚙️ Notes

- Bootstrapped with Vite and TypeScript.
- Uses OpenStreetMap tiles via Leaflet with CSS theme filtering, avoiding paid map API keys.
- Designed around modular views and synchronized state across listing details, map exploration, and owner edits.


## 🚀 Live Demo

👉 https://rentio.vercel.app


## 📸 Screenshots

### Home & Listings
![Home](./public/screenshots/home-1.png)
![Home](./public/screenshots/home-2.png)

### Property Details & Editor
![Details](./public/screenshots/details-1.png)
![Editor](./public/screenshots/editor-1.png)

### Interactive Map
![Map](./public/screenshots/map-1.png)
![Map Desktop](./public/screenshots/map-2.png)


## 📦 Installation

```bash
git clone [https://github.com/walterbardier/rentio.git](https://github.com/walterbardier/rentio.git)
cd rentio
npm install
cp .env.example .env
npm run dev