# Karriera

AI job-market prep app for students (302-CSE Mobile App Development, UMIB).

CV review · job & internship listings from Kosovo portals · "Am I a fit for this job?" · AI interview with a 3D avatar (camera + voice, Albanian / English / German) · learning links.

## Shkarko për Android

**[Shkarko APK-në e fundit](https://github.com/VocaDev/karriera/releases/latest/download/karriera.apk)** (rreth 135 MB, Android 7 ose më i ri)

1. Hape linkun në telefon dhe shkarko skedarin.
2. Hape skedarin dhe, nëse Android-i pyet, lejo instalimin nga ky burim.
3. Punët shihen pa llogari; për CV-në, "A jam gati?" dhe intervistën krijo një llogari falas.

[Të gjitha versionet](https://github.com/VocaDev/karriera/releases) · [Politika e privatësisë](https://vocadev.github.io/karriera/privatesia.html) · [Si ta fshish llogarinë](https://vocadev.github.io/karriera/fshi-llogarine.html)

## Testimet me përdorues

7 persona jashtë ekipit e provuan app-in në telefonat e tyre. Çka gjetën dhe 6 rregullimet pas tyre: **[TESTIMET.md](TESTIMET.md)**

## Stack

React Native + Expo (SDK 58, TypeScript, expo-router) · Supabase (Auth, Postgres + RLS, Storage, Edge Functions) · AI through Edge Functions only.

## Run

```bash
npm install
npx expo start
```

Open with Expo Go (same WiFi), or `npx expo start --tunnel` on networks that block LAN.

## Team

Genti · Edonik
