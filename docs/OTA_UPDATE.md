# OTA Update Implementation

## Overview
Implementasi splash screen dengan OTA (Over-The-Air) update menggunakan expo-updates. App akan otomatis check, download, dan apply update saat launch.

## Flow
1. **App Launch** → Splash screen muncul dengan logo + tagline
2. **Check Update** (0-20%) → "Checking for updates..."
3. **Download Update** (20-90%) → "Downloading update..." + progress bar
4. **Apply Update** (90-100%) → "Applying update..." → Auto reload
5. **App Ready** → Masuk ke app normal

## Features Implemented

### ✅ Splash Screen Design
- Logo: `splash-icon.png` (transparent background, 200x200)
- Tagline: "Track Your Money, Build Your Future"
- Progress bar: Thin 4px bar dengan persentase
- Theme: Follow system (light/dark mode)
- Layout: Logo + tagline di center, progress bar di bottom (safe area)

### ✅ Progress Stages
- **0-20%**: Checking for updates
- **20-90%**: Downloading update
- **90-100%**: Applying update

### ✅ Error Handling
- **Check failed**: Skip & masuk app (silent)
- **Download failed**: Dialog "Download Failed" dengan tombol [Retry] [Skip]
- **Slow connection**: Dialog "Slow Connection" setelah 15 detik dengan tombol [Wait] [Continue to App]
- **Update error**: Full screen error dengan tombol [Try Again] [Continue Anyway]

### ✅ Timeouts
- Check: 10 seconds
- Download: 30 seconds
- Slow connection trigger: 15 seconds

### ✅ Behavior
- **Force update**: Semua update wajib (no skip button kecuali error)
- **Development mode**: Auto-skip update check (instant ke app)
- **No update**: Instant masuk app (<500ms)
- **Rate limiting**: Check setiap launch

## File Structure

```
components/splash/
├── index.ts                    # Exports
├── UpdateSplash.tsx            # Main splash screen dengan logo, tagline, progress
├── UpdateSplashWrapper.tsx     # Wrapper component untuk integrate hook + dialogs
├── UpdateDialogs.tsx           # ErrorDialog, SlowConnectionDialog, UpdateErrorScreen
└── useOTAUpdate.ts             # Hook untuk OTA update logic

app/
└── _layout.tsx                 # Integrated UpdateSplashWrapper di root
```

## Components

### 1. UpdateSplash
Visual splash screen dengan:
- Logo (200x200)
- App name "Money Tracker"
- Tagline "Track Your Money, Build Your Future"
- Progress bar + persentase
- Stage text (checking/downloading/applying)

**Props:**
```typescript
interface UpdateSplashProps {
  progress: number;              // 0-100
  stage: 'checking' | 'downloading' | 'applying';
}
```

### 2. useOTAUpdate Hook
Custom hook yang handle:
- Check for updates (expo-updates checkForUpdateAsync)
- Download updates (expo-updates fetchUpdateAsync)
- Apply updates (expo-updates reloadAsync)
- Error handling & timeouts
- Slow connection detection

**Returns:**
```typescript
[UpdateState, UpdateControls]

UpdateState: {
  stage: 'idle' | 'checking' | 'downloading' | 'applying' | 'ready' | 'error'
  progress: number (0-100)
  error: string | null
  isSlowConnection: boolean
  isUpdateAvailable: boolean
}

UpdateControls: {
  retry: () => Promise<void>
  continueToApp: () => void
  applyUpdate: () => Promise<void>
}
```

**Logic:**
1. Auto-skip jika `__DEV__ === true`
2. Check for update dengan timeout 10s
3. Jika ada update → download dengan timeout 30s
4. Jika download >15s → set `isSlowConnection = true`
5. Download selesai → apply update → reload app
6. Error → set `stage = 'error'`

### 3. UpdateDialogs
Tiga dialog components:

**ErrorDialog**
- Title: "Download Failed"
- Message: "Could not download update. Check your connection."
- Buttons: [Retry] [Skip for now]

**SlowConnectionDialog**
- Title: "Slow Connection"
- Message: "Update is taking longer than usual. Continue in background?"
- Buttons: [Wait] [Continue to App]
- Trigger: Setelah 15 detik download

**UpdateErrorScreen**
- Full screen error
- Icon: ⚠️
- Title: "Update Error"
- Message: "Something went wrong while updating."
- Error detail text
- Buttons: [Try Again] [Continue Anyway]

### 4. UpdateSplashWrapper
Orchestrator component yang:
- Menggunakan useOTAUpdate hook
- Render splash screen saat update
- Render dialogs saat error/slow connection
- Render children (app) saat ready

**Logic Flow:**
```typescript
if (stage === 'error' && error) {
  return <UpdateErrorScreen />
}

if (stage === 'ready') {
  return <>{children}</>
}

return (
  <>
    <UpdateSplash progress={progress} stage={stage} />
    <ErrorDialog visible={...} />
    <SlowConnectionDialog visible={...} />
  </>
)
```

## Usage

Sudah terintegrasi di `app/_layout.tsx`:

```tsx
import { UpdateSplashWrapper } from '@/components/splash/UpdateSplashWrapper';

export default function RootLayout() {
  return (
    <UpdateSplashWrapper>
      <SQLiteProvider databaseName="moneytracker.db" onInit={initializeDatabase}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          {/* Rest of app */}
        </ThemeProvider>
      </SQLiteProvider>
    </UpdateSplashWrapper>
  );
}
```

## Testing

### Development Mode
- Update check **disabled** otomatis
- Splash screen instant skip
- Console log: `[OTA] Skipping update check - development mode`

**Test:**
```bash
npx expo start
# App langsung masuk tanpa splash
```

### Production Build Testing
1. Build preview APK: `eas build --profile preview --platform android`
2. Install APK di device
3. Publish update: `eas update --branch preview --message "Test update"`
4. Close app completely
5. Launch app → akan muncul splash + download update

### Console Logs
Semua event di-log dengan prefix `[OTA]`:
```
[OTA] Starting update check...
[OTA] Update available: {...}
[OTA] Starting download...
[OTA] Download complete, applying update...
[OTA] Reloading app...
```

Error logs:
```
[OTA] Check failed: Network timeout
[OTA] Download failed: Connection lost
```

## Configuration

### Timeout Adjustment
Edit `components/splash/useOTAUpdate.ts`:

```typescript
const TIMEOUTS = {
  CHECK: 10000,              // Check timeout (ms)
  DOWNLOAD: 30000,           // Download timeout (ms)
  SLOW_CONNECTION: 15000,    // Slow connection trigger (ms)
};
```

### Progress Stage Adjustment
Edit progress calculation di `useOTAUpdate.ts`:

```typescript
const updateProgress = (stage, percent) => {
  if (stage === 'checking') {
    finalProgress = Math.min(percent * 0.2, 20); // 0-20%
  } else if (stage === 'downloading') {
    finalProgress = 20 + Math.min(percent * 0.7, 70); // 20-90%
  } else if (stage === 'applying') {
    finalProgress = 90 + Math.min(percent * 0.1, 10); // 90-100%
  }
};
```

### Native Splash Screen (Optional)
Untuk remove logo dari native splash (hanya solid color):

Edit `app.json`:
```json
[
  "expo-splash-screen",
  {
    "backgroundColor": "#ffffff",
    "dark": {
      "backgroundColor": "#000000"
    }
  }
]
```

Lalu rebuild: `eas build --profile preview --platform android`

## Known Limitations

1. **Progress simulation**: expo-updates tidak provide real download progress, jadi progress bar di-simulate dengan interval
2. **No background download**: Jika user pilih "Continue to App" saat slow connection, download akan di-cancel (tidak continue di background)
3. **Force reload**: Apply update harus reload app (tidak bisa hot-swap)
4. **Development mode**: Update check tidak jalan di `__DEV__` mode

## Troubleshooting

### Update tidak terdeteksi
- Pastikan `runtimeVersion` di app.json match dengan binary
- Check EAS dashboard apakah update sudah published
- Pastikan device terhubung internet
- Check console log untuk error

**Solution:**
```bash
# Check runtime version
grep -A5 "runtimeVersion" app.json

# Check EAS updates
eas update:list --branch preview

# Force publish update
eas update --branch preview --message "Force update"
```

### Splash screen tidak muncul
- Pastikan running di production build (bukan development)
- Check `__DEV__` flag
- Verify `UpdateSplashWrapper` di `_layout.tsx`

**Solution:**
```bash
# Verify wrapper in _layout.tsx
grep -A3 "UpdateSplashWrapper" app/_layout.tsx

# Build production APK
eas build --profile preview --platform android
```

### Download timeout
- Increase `TIMEOUTS.DOWNLOAD` jika koneksi lambat
- Check ukuran update di EAS dashboard
- Pastikan tidak ada firewall/VPN yang block

**Solution:**
```typescript
// Increase timeout to 60 seconds
const TIMEOUTS = {
  CHECK: 10000,
  DOWNLOAD: 60000,  // Changed from 30000
  SLOW_CONNECTION: 15000,
};
```

### Progress bar stuck
- Check console log untuk error
- Verify expo-updates version compatible
- Try clearing app cache

**Solution:**
```bash
# Clear Expo cache
npx expo start --clear

# Reinstall dependencies
rm -rf node_modules
npm install

# Rebuild app
eas build --profile preview --platform android
```

## EAS Update Commands

```bash
# Publish update ke preview channel
eas update --branch preview --message "v1.3.0: OTA splash screen"

# Publish update ke production channel
eas update --branch production --message "v1.3.0: Auto-update with progress"

# View update history
eas update:list --branch preview

# View specific update details
eas update:view <update-id>

# Rollback to previous update
eas update:republish --branch preview --group <group-id>

# Delete update (jangan dilakukan di production!)
eas update:delete <update-id>
```

## Best Practices

1. **Test di preview dulu** sebelum publish ke production
2. **Message descriptive** saat publish update
3. **Monitor adoption rate** via EAS dashboard
4. **Rollback plan** siap jika ada critical bug
5. **Update frequency** jangan terlalu sering (max 1x per hari)
6. **Breaking changes** harus rebuild app, bukan OTA update
7. **Runtime version** increment jika ada native changes

## Advanced: Custom Update Behavior

### Skip update di kondisi tertentu
Edit `useOTAUpdate.ts`:

```typescript
const checkForUpdate = async () => {
  // Custom logic: skip update di jam sibuk
  const hour = new Date().getHours();
  if (hour >= 9 && hour <= 17) {
    console.log('[OTA] Skipping update - business hours');
    setShouldContinue(true);
    return;
  }
  
  // Normal flow
  // ...
};
```

### Show changelog setelah update
Tambah state di `UpdateSplashWrapper.tsx`:

```typescript
const [showChangelog, setShowChangelog] = useState(false);

useEffect(() => {
  const lastVersion = AsyncStorage.getItem('lastVersion');
  const currentVersion = Updates.manifest?.version;
  
  if (lastVersion !== currentVersion) {
    setShowChangelog(true);
    AsyncStorage.setItem('lastVersion', currentVersion);
  }
}, []);

if (showChangelog) {
  return <ChangelogModal onClose={() => setShowChangelog(false)} />;
}
```

### Track update analytics
```typescript
const downloadUpdate = async () => {
  try {
    // Track start
    Analytics.track('update_download_start');
    
    const result = await Updates.fetchUpdateAsync();
    
    // Track success
    Analytics.track('update_download_success', {
      version: result.manifest?.version,
      size: result.manifest?.assets?.length,
    });
  } catch (error) {
    // Track error
    Analytics.track('update_download_failed', {
      error: error.message,
    });
  }
};
```

---

**Version:** 1.3.0  
**Date:** 2026-08-15  
**Author:** 8uNny