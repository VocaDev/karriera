# APK-ja për Android (WP22a)

**APK-ja e gatshme:** [karriera.apk](https://github.com/VocaDev/karriera/releases/latest/download/karriera.apk) (versioni i fundit te [Releases](https://github.com/VocaDev/karriera/releases)). Hapat më poshtë janë për të ndërtuar një të re.

- `android.package`: `com.vocadev.karriera` (te `app.json`). Pas APK-së së parë që u jepet testuesve s'ndryshohet më: Android-i e trajton si app tjetër.
- `eas.json`: profili `preview` jep **APK** që instalohet direkt; `production` jep AAB (për dyqan, jo për testues).
- Keystore-i menaxhohet nga EAS. Asnjë `.jks` s'futet në git.

Komandat nisen në PowerShell, nga rrënja e projektit, te `main` (pasi ky ndryshim të jetë bashkuar), me `git status` të pastër dhe pas `npm ci`.

## 1. Hyrja në Expo (vetëm herën e parë)

`npx` e shkarkon `eas-cli` (paketa zyrtare e Expo-s, github.com/expo/eas-cli). Fjalëkalimin e shkruan vetë.

```powershell
npx eas-cli@27.11.0 login
```

```powershell
npx eas-cli@27.11.0 whoami
```

Projekti është i lidhur tashmë (`extra.eas.projectId` te `app.json`), ndaj llogaria duhet të ketë qasje në të.

## 2. Variablat e app-it te EAS (vetëm herën e parë)

`.env` s'është në git, ndaj EAS **s'e merr**. Pa këto dy variabla APK-ja ndërtohet, por rrëzohet sapo hapet (`src/lib/supabase.ts` hedh gabim). Shiko çka ekziston:

```powershell
npx eas-cli@27.11.0 env:list --environment preview
```

Nëse mungojnë, zëvendëso `VLERA` me vlerat nga `.env` yt:

```powershell
npx eas-cli@27.11.0 env:set --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value VLERA --visibility plaintext
```

```powershell
npx eas-cli@27.11.0 env:set --environment preview --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value VLERA --visibility plaintext
```

- Vetëm çelësi **publishable**. Çdo `EXPO_PUBLIC_*` lexohet nga kushdo që e ka APK-në.
- **Mos përdor `env:push` me `.env`:** i dërgon të gjitha rreshtat, edhe çelësin sekret nëse e ke aty për testet.
- **Kurrë** fjalëkalime ose çelësa sekretë si `EXPO_PUBLIC_*` te EAS (do të hynin në APK).
- Për `production` përsërit me `--environment production`.

## 3. Ndërtimi

```powershell
npx eas-cli@27.11.0 build -p android --profile preview
```

Herën e parë pyet për keystore: përgjigju **po** që ta krijojë EAS. Në fund jep një link: hape në telefonin Android, shkarko APK-në dhe lejo instalimin nga ky burim.

Plani falas i Expo-s ka kufi ndërtimesh në muaj dhe radhë pritjeje, ndaj mos e nis APK-në e parë ditën e fundit.

## Versioni i ri pa APK të re (Expo Go dhe APK-të e instaluara)

Ndryshimet vetëm në JavaScript dërgohen si përditësim në kanalin `preview`. Ndërtohen te serverët e Expo-s, sepse Smart App Control i Windows-it e bllokon `hermesc.exe` në laptop:

```powershell
npx eas-cli workflow:run .eas/workflows/publiko-preview.yml -F mesazhi="çka ndryshoi"
```

## 4. Kontrolli në telefon (një Android që s'është i yni)

- [ ] Instalohet dhe hapet; ikona është Unaza (edhe te "ikonat me temë" të Android-it, nëse telefoni i ka).
- [ ] Splash-i në temë të çelët dhe të errët (në Expo Go s'shihet).
- [ ] Hyrja me llogari, pastaj CV → Punët → A jam gati? → Intervista → Rezultatet.
- [ ] Lejet e kamerës, mikrofonit, vendndodhjes dhe njoftimeve kërkohen vetëm kur duhen; refuzimi s'e rrëzon app-in.

## E njohur

`npx expo-doctor` raporton se mungon `expo-asset` (peer i `expo-audio`). Tani lidhet gjithsesi, sepse `expo` e ka si varësi (`expo-modules-autolinking resolve` e liston). Rregullimi, nëse Genti jep "po": `npx expo install expo-asset`.
