# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.


## Native App Roadmap

### Phase 1 (Now): Web App
- Single React app serving all 3 roles
- Deployed to Vercel

### Phase 2 (After Team Management + Super Admin): Native Apps
- **Admin Desktop** (Windows .msi) — Tauri
- **Dispatcher Desktop** (Windows .msi) — Tauri
- **Dispatcher Mobile** (Android APK) — Capacitor
- **Engineer Mobile** (Android APK) — Capacitor
- Distribution: Direct download + auto-update
- Signing: EV code signing cert (Windows), self-signed keystore (Android)

### Why Option A (separate dashboards) is critical
- Each native build strips out unused role code
- Smaller APK/EXE sizes
- Clear permission boundaries for security audits
- Can ship per-role updates without touching other apps