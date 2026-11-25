# Graph Report - Money-Tracker  (2026-11-25)

## Corpus Check
- Corpus is ~24,084 words - fits in a single context window. You may not need a graph.

## Summary
- 425 nodes · 1043 edges · 35 communities (18 shown, 17 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 21 edges (avg confidence: 0.85)
- Token cost: 112,197 input · 0 output

## Community Hubs (Navigation)
- App Routes & Shared UI
- Data Layer & Repositories
- Root Layout & OTA Splash
- Dashboard & Design System
- README Architecture Docs
- Expo App Config
- Expo SDK Dependencies
- Expo Feature Dependencies
- Lint & Type Tooling
- Project Reset Script
- Database Schema
- Haptic Tab Navigation
- Metro Bundler Config
- App Icon Imagery
- NPM Scripts
- TypeScript Config
- Backup Restore Service
- Favicon Imagery
- Splash Icon Imagery
- Animated Demo Component
- Android Splits Plugin
- expo-constants Dependency
- expo-document-picker Dependency
- expo-linking Dependency
- expo-sharing Dependency
- expo-status-bar Dependency
- expo-system-ui Dependency
- react-dom Dependency
- react-native-web Dependency
- react-native-worklets Dependency
- React Navigation Dependency
- Theme Colors

## God Nodes (most connected - your core abstractions)
1. `ThemedText()` - 39 edges
2. `react-native` - 34 edges
3. `react` - 26 edges
4. `Button()` - 25 edges
5. `DashboardScreen()` - 23 edges
6. `Screen()` - 19 edges
7. `useTransactionRepository()` - 18 edges
8. `expo` - 17 edges
9. `Input()` - 17 edges
10. `formatCurrency()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `RootLayout()` --calls--> `UpdateSplashWrapper()`  [EXTRACTED]
  app/_layout.tsx → components/splash/UpdateSplashWrapper.tsx
- `CategoriesPage()` --calls--> `ManageCategoriesScreen()`  [EXTRACTED]
  app/categories.tsx → src/features/categories/ManageCategoriesScreen.tsx
- `ThemedText()` --calls--> `useThemeColor()`  [EXTRACTED]
  components/themed-text.tsx → hooks/use-theme-color.ts
- `EditAccountScreen()` --calls--> `Button()`  [EXTRACTED]
  app/accounts/edit.tsx → src/components/Button.tsx
- `EditAccountScreen()` --calls--> `Input()`  [EXTRACTED]
  app/accounts/edit.tsx → src/components/Input.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Financial Health Metric Model** — readme_savings_rate_metric, readme_emergency_fund_runway_metric, readme_debt_service_ratio_metric, readme_overall_health_score [EXTRACTED 1.00]
- **SQLite Data Model (5 Tables)** — readme_table_accounts, readme_table_transactions, readme_table_bills, readme_table_debts, readme_table_savings_targets [EXTRACTED 1.00]
- **OTA Update Splash Component Group** — readme_ota_update_splash, readme_update_splash_component, readme_use_ota_update_hook, readme_update_dialogs_component, readme_update_splash_wrapper [EXTRACTED 1.00]

## Communities (35 total, 17 thin omitted)

### Community 0 - "App Routes & Shared UI"
Cohesion: 0.12
Nodes (37): ACCOUNT_TYPES, COLORS, EditAccountScreen(), CategoriesPage(), expo-router, Button(), ButtonProps, Input() (+29 more)

### Community 1 - "Data Layer & Repositories"
Cohesion: 0.11
Nodes (34): expo-sqlite, @expo/vector-icons, react-native-safe-area-context, buildCategoryRepository(), useCategoryRepository(), Account, Bill, ExpenseCategory (+26 more)

### Community 2 - "Root Layout & OTA Splash"
Cohesion: 0.08
Nodes (33): RootLayout(), unstable_settings, ParallaxScrollView(), Props, styles, ErrorDialog(), ErrorDialogProps, SlowConnectionDialog() (+25 more)

### Community 3 - "Dashboard & Design System"
Cohesion: 0.10
Nodes (27): DonutChart(), Card(), CardProps, ListItem(), ListItemProps, StatCard(), StatCardProps, DashboardScreen() (+19 more)

### Community 4 - "README Architecture Docs"
Cohesion: 0.09
Nodes (32): AGENTS.md Import Directive, Bills/Debts Payment Integration, Budget Calculator (50/30/20 Rule), SQLite to Repository to Feature Screen Data Flow, Debt Service Ratio Metric, EAS Build Profiles (preview APK / production AAB), Emergency Fund Runway Metric, Expo Router 6 File-Based Routing (+24 more)

### Community 5 - "Expo App Config"
Cohesion: 0.07
Nodes (29): edgeToEdgeEnabled, package, predictiveBackGestureEnabled, projectId, reactCompiler, typedRoutes, expo, android (+21 more)

### Community 6 - "Expo SDK Dependencies"
Cohesion: 0.11
Nodes (19): dependencies, expo-build-properties@~1.0.10, expo-font@~14.0.12, expo-linear-gradient@~15.0.8, expo-router@~6.0.24, expo-sqlite@~16.0.10, expo-updates@~29.0.20, @expo/vector-icons@^15.0.3 (+11 more)

### Community 7 - "Expo Feature Dependencies"
Cohesion: 0.12
Nodes (15): allowScripts, expo-image@~3.0.11, expo-print@~15.0.8, expo-splash-screen@~31.0.13, react-native-gesture-handler@~2.28.0, react-native-gifted-charts@^1.4.77, main, name (+7 more)

### Community 8 - "Lint & Type Tooling"
Cohesion: 0.15
Nodes (13): { defineConfig }, expoConfig, devDependencies, eslint@^9.25.0, eslint-config-expo@~10.0.0, tailwindcss@^3.4.17, @types/react@~19.1.0, typescript@~5.9.2 (+5 more)

### Community 9 - "Project Reset Script"
Cohesion: 0.17
Nodes (7): exampleDirPath, fs, oldDirs, path, readline, rl, root

### Community 10 - "Database Schema"
Cohesion: 0.33
Nodes (9): DEFAULT_CATEGORIES, ensureDefaultCategories(), initializeDatabase(), migrateToV2(), migrateToV3(), migrateToV4(), migrateToV5(), migrateToV6() (+1 more)

### Community 11 - "Haptic Tab Navigation"
Cohesion: 0.25
Nodes (6): expo-haptics@~15.0.8, @react-navigation/bottom-tabs@^7.4.0, @react-navigation/elements@^2.6.3, expo-haptics, @react-navigation/bottom-tabs, @react-navigation/elements

### Community 12 - "Metro Bundler Config"
Cohesion: 0.25
Nodes (7): config, { getDefaultConfig }, { withNativeWind }, expo@~54.0.37, nativewind@^4.2.6, expo, nativewind

### Community 13 - "App Icon Imagery"
Cohesion: 0.43
Nodes (7): Soft 3D Toy-Render Visual Style (clay/plastic shading, no outlines), Money-Tracker App Icon (wallet with banknotes, 3D render), Green Banknotes Protruding from Wallet, Cyan-to-Turquoise Radial Gradient Background, Money-Tracker Brand Identity: Personal Finance / Expense Tracking, Square 1024x1024 Single-Subject Icon Composition (no text, centered, readable at small sizes), Brown Leather Wallet (central subject, stitched seams, snap-button strap)

### Community 14 - "NPM Scripts"
Cohesion: 0.29
Nodes (7): scripts, android, ios, lint, reset-project, start, web

### Community 15 - "TypeScript Config"
Cohesion: 0.29
Nodes (6): expo/tsconfig.base, compilerOptions, paths, strict, extends, include

### Community 17 - "Favicon Imagery"
Cohesion: 0.60
Nodes (6): Thick blue upward chevron mark centered in the icon, Pale blue field with a single saturated blue accent, Upward/rising trend motif suggesting financial growth, Money Tracker favicon: rounded-square app icon, Soft rounded-square container with generous corner radius, Single-glyph minimalist icon design for small-size legibility

### Community 18 - "Splash Icon Imagery"
Cohesion: 0.50
Nodes (5): Green paper banknotes protruding from the wallet, Soft 3D clay-style illustration identity: warm brown + money-green palette, rounded shapes, white background, 3D-rendered brown leather bifold wallet with stitched seams and button clasp, Money tracking / personal finance management concept signified by wallet full of cash, splash-icon.png (app splash/launcher icon asset)

## Ambiguous Edges - Review These
- `Money Tracker favicon: rounded-square app icon` → `Upward/rising trend motif suggesting financial growth`  [AMBIGUOUS]
  assets/images/favicon.png · relation: rationale_for

## Knowledge Gaps
- **13 isolated node(s):** `expo/tsconfig.base`, `AGENTS.md Import Directive`, `TypeScript Strict Mode`, `Expo Router 6 File-Based Routing`, `NativeWind v4 Styling` (+8 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 129 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react-native` connect `Root Layout & OTA Splash` to `App Routes & Shared UI`, `Data Layer & Repositories`, `Dashboard & Design System`, `Expo SDK Dependencies`, `Expo Feature Dependencies`?**
  _High betweenness centrality (0.120) - this node is a cross-community bridge._
- **What connects `expo/tsconfig.base`, `AGENTS.md Import Directive`, `TypeScript Strict Mode` to the rest of the system?**
  _13 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App Routes & Shared UI` be split into smaller, more focused modules?**
  _Cohesion score 0.11581920903954802 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Root Layout & OTA Splash` to `App Routes & Shared UI`, `Data Layer & Repositories`, `Dashboard & Design System`, `Expo SDK Dependencies`, `Expo Feature Dependencies`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `Data Layer & Repositories` be split into smaller, more focused modules?**
  _Cohesion score 0.10708898944193061 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `Expo SDK Dependencies` to `Expo Feature Dependencies`, `Haptic Tab Navigation`, `Metro Bundler Config`, `Animated Demo Component`, `expo-constants Dependency`, `expo-document-picker Dependency`, `expo-linking Dependency`, `expo-sharing Dependency`, `expo-status-bar Dependency`, `expo-system-ui Dependency`, `react-dom Dependency`, `react-native-web Dependency`, `react-native-worklets Dependency`, `React Navigation Dependency`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Money Tracker favicon: rounded-square app icon` and `Upward/rising trend motif suggesting financial growth`?**
  _Edge tagged AMBIGUOUS (relation: rationale_for) - confidence is low._