# react-native-notitoast

Neat, **mobile-notification-style** toasts for React Native — success, error, warning and info, with images, app icon, variants and full customization.
Zero dependencies · TypeScript · Expo & bare RN · light/dark mode · glass effect · swipe to dismiss · reduce-motion aware · keyboard aware.

![Options reference 1](https://raw.githubusercontent.com/vasanthakumar2k/react-native-notitoast/main/docs/notitoast-reference-1.png)
![Options reference 2](https://raw.githubusercontent.com/vasanthakumar2k/react-native-notitoast/main/docs/notitoast-reference-2.png)

## Install

```sh
npm install react-native-notitoast
```

Requires `react-native >= 0.72`. Works in Expo Go — no native code.

## Version support

The library has no native code, so the real limits come from the React Native version you use. Minimum = oldest setup that works. Maximum = newest setup the library is developed against.

| Tool / Platform | Minimum (basic support) | Maximum (latest tested) |
| --- | --- | --- |
| React | 18.0.0 | 19.3.x |
| React Native | 0.72.0 | 0.88.1 |
| Node.js | 18 LTS (16.x works for RN 0.72) | 22.13+ (RN 0.88 requires `^22.13.0 || ^24.3.0 || >=26.0.0`) |
| npm | 8.x | 10.9+ (bundled with Node 22.13) |
| nvm (Node Version Manager) | any — e.g. `nvm install 18` | any — `nvm install 22.13.0` or newer |
| Yarn (optional) | 1.22 | 4.x |
| Expo SDK (optional) | 48 | latest SDK that ships the RN versions above |
| TypeScript (optional) | 4.8 | 5.x or newer |
| JDK | 11 (RN 0.72) | 17 (RN 0.88 Kotlin toolchain) |
| Gradle | 8.0.1 (RN 0.72) | 9.4.1 |
| Android Gradle Plugin | 7.4.x | 9.2.1 |
| Android `minSdkVersion` | 21 | 24 |
| Android `compileSdkVersion` / `targetSdkVersion` | 33 / 33 | 37 / 36 |
| Android Studio | Flamingo (2022.2) | latest stable |
| iOS deployment target | 12.4 | 15.1 |
| Xcode | 14 | 16.1 or newer |
| CocoaPods | 1.12 | latest |

Tip: use nvm to switch Node versions per project:

```sh
nvm install 22.13.0
nvm use 22.13.0
node -v && npm -v
```

> Maximum values are read from React Native 0.88.1 (Gradle, Android Gradle Plugin, SDK levels, iOS target, Xcode, Node). They are set by React Native itself, not by this library. For the exact numbers for your RN version, check the [React Native Upgrade Helper](https://react-native-community.github.io/upgrade-helper/).

## Setup

```tsx
import { ToastProvider } from 'react-native-notitoast';

export default function App() {
  return (
    <ToastProvider>
      <RootNavigator />
    </ToastProvider>
  );
}
```

## Usage

```tsx
import { toast } from 'react-native-notitoast';

toast.success('Payment successful', '₹499 paid to Arun Stores');
toast.error('Upload failed', 'Check your internet connection');
toast.warning('Low storage', 'Only 200 MB left on device');
toast.info('New update', 'Version 2.1 is available');
```

Every option below works **globally** (as a `<ToastProvider>` prop) and **per toast** (third argument). Per-toast values win.

## Customization recipes

### Image left or right

```tsx
toast.info('Priya sent a photo', 'Check out this view!', {
  image: { uri: 'https://example.com/photo.jpg' },
  imagePosition: 'left', // default 'right'
});
```

A left image takes the icon's place, with a small type badge on its corner (`showTypeBadge: false` to remove).

### App icon (basic Android-toast style)

```tsx
<ToastProvider appIcon={require('./assets/icon.png')}>
```

Leave `appIcon` unset and nothing shows there.

### No icons — still clean

```tsx
<ToastProvider showIcon={false}>
```

Without a left icon, a thin colored accent stripe marks the type automatically. Turn that off too with `showAccentBar: false` for a plain text card.

### Duration

```tsx
<ToastProvider duration={3000} />                       // all toasts
<ToastProvider durations={{ error: 6000, success: 2000 }} /> // per type
toast.success('Saved', undefined, { duration: 1500 });   // one toast
toast.info('Read me', 'Stays until closed', { duration: 0 }); // sticky
```

Defaults: error 5000ms, warning 4000ms, success/info 3500ms.

### Progress bar (off by default)

```tsx
<ToastProvider showProgress />
toast.success('Saved', 'Draft saved', { showProgress: true });
```

### Lines

```tsx
toast.info('A long title that can wrap', 'Long message…', {
  titleLines: 2,   // default 1
  messageLines: 0, // default 3, 0 = unlimited
});
```

### Size

```tsx
<ToastProvider width="90%" maxWidth={420} minHeight={64} borderRadius={14} iconSize={36} imageSize={48} />
toast.info('Fixed height', 'This one is 80px', { height: 80 });
```

### Card color and variants

```tsx
<ToastProvider variant="tinted" />   // 'default' | 'tinted' | 'filled'
toast.error('Payment failed', 'Card declined', { variant: 'filled' });

toast.info('Custom', 'Any colors you like', {
  backgroundColor: '#0F172A',
  borderColor: '#1E293B',
  titleColor: '#F8FAFC',
  messageColor: '#CBD5E1',
  accentColor: '#A855F7',
});

<ToastProvider colors={{ success: '#10B981', info: '#6366F1' }} />
```

### Glass effect (new)

![Glass toasts over an orders app screen, light theme](https://raw.githubusercontent.com/vasanthakumar2k/react-native-notitoast/main/docs/notitoast-glass-1.png)

```tsx
<ToastProvider glassEffect />                           // every toast
toast.success('Saved', 'Frosted card', { glassEffect: true });   // one toast
toast.info('Softer', 'Less blur', { glassEffect: true, glassIntensity: 30 });
```

Works on iOS and Android, for every message type (success, error, warning, info), and follows the light / dark theme. Out of the box it is a frosted card: translucent background, a single flat pane: an even frosted tint with a hairline border, and no shadow or inner layers The package still has **zero dependencies**.

For a real blur of whatever is behind the toast, install one blur library in your app. It is picked up automatically, nothing to configure:

```bash
npx expo install expo-blur            # Expo (iOS and Android; Android blur needs SDK 51+)
# or
npm install @react-native-community/blur   # bare React Native
```

![Glass toasts over an orders app screen, dark theme](https://raw.githubusercontent.com/vasanthakumar2k/react-native-notitoast/main/docs/notitoast-glass-2.png)

_The images are illustrations of the look, drawn as web mockups, not device screenshots._

`glassIntensity` (0–100, default 60) sets the blur strength when a blur library is present. Use it with the default or `filled` variants; a custom `backgroundColor` / `borderColor` still wins.

### Reduce motion (new in 2.1)

By default toasts follow the system "Reduce Motion" setting and fade instead of sliding. Force it either way:

```tsx
<ToastProvider reduceMotion />                          // always fade
toast.info('Hi', undefined, { reduceMotion: false });   // always slide
```

### Keyboard (new in 2.1)

On iOS, bottom toasts lift above the keyboard automatically. Turn it off with `<ToastProvider avoidKeyboard={false} />`. Android already resizes the window, so nothing changes there.

### Update a toast in place

```tsx
const id = toast.info('Uploading…', 'Please wait', { duration: 0 });
toast.success('Uploaded', 'Your file is live', { id });
```

### Hide

```tsx
toast.hide(id);  toast.hide();  toast.hideAll();
```

Hook form: `const toast = useToast();`

## All options

### Appearance (provider **and** per toast)

| Option | Type | Default |
| --- | --- | --- |
| `position` | `'top' \| 'bottom'` | `'top'` |
| `duration` | ms, `0` = sticky | per type |
| `showProgress` | `boolean` | `false` |
| `glassEffect` | `boolean` — frosted-glass card, real blur if `expo-blur` / `@react-native-community/blur` is installed | `false` |
| `glassIntensity` | `0–100` blur strength | `60` |
| `reduceMotion` | `boolean` — fade instead of slide | system setting |
| `showIcon` | `boolean` | `true` |
| `showTypeBadge` | `boolean` — badge on left image / app icon | `true` |
| `showAccentBar` | `boolean` | auto (on when no left icon) |
| `imagePosition` | `'left' \| 'right'` | `'right'` |
| `appIcon` | `ImageSourcePropType` | — (hidden) |
| `variant` | `'default' \| 'tinted' \| 'filled'` | `'default'` |
| `backgroundColor` `borderColor` `titleColor` `messageColor` | `string` | theme |
| `titleLines` | `number`, `0` = unlimited | `1` |
| `messageLines` | `number`, `0` = unlimited | `3` |
| `width` `maxWidth` `minHeight` `height` | number or `'%'` | `'100%'`, `560`, —, — |
| `borderRadius` | `number` | `18` |
| `iconSize` | `number` | `40` |
| `imageSize` | `number` | `44` |
| `style` `titleStyle` `messageStyle` | style overrides | — |

### Per toast only

| Option | Type |
| --- | --- |
| `type` | `'success' \| 'error' \| 'warning' \| 'info'` |
| `title`, `message` | `string` |
| `image` | `ImageSourcePropType` |
| `icon` | `ImageSourcePropType` — custom left icon / avatar |
| `accentColor` | `string` |
| `id` | `string` — reuse to update |
| `onPress`, `onHide` | `() => void` |

### Provider only

| Prop | Type | Default |
| --- | --- | --- |
| `theme` | `'light' \| 'dark' \| 'system'` | `'system'` |
| `colors` | `{ success?, error?, warning?, info? }` | green / red / amber / blue |
| `durations` | `{ success?, error?, warning?, info? }` | 3500 / 5000 / 4000 / 3500 |
| `topOffset` | `number` | below the notch / Dynamic Island on iOS, status bar + 8 on Android |
| `bottomOffset` | `number` | `40` |
| `avoidKeyboard` | `boolean` — lift bottom toasts above the iOS keyboard | `true` |

**Left slot priority:** left `image` → `icon` → `appIcon` → type icon → accent stripe.

**Safe area tip:** `<ToastProvider topOffset={useSafeAreaInsets().top + 8}>`

## Behaviour

- Toasts queue: one at a time, the next slides in after.
- Swipe up to dismiss (down for bottom toasts), or tap to close. Press and hold pauses the timer.
- Announced to screen readers. Respects the system Reduce Motion setting.
- The progress bar runs on the native driver, so it stays smooth when the JS thread is busy.
- Toasts render behind an open React Native `<Modal>`. Put another `<ToastProvider>` inside the modal if needed.

## License

MIT
