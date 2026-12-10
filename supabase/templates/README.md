# Supabase Auth: email-i dhe linqet

Dy skedarë:

- `auth.toml`: Site URL, Redirect URLs, gjatësia dhe afati i kodit, subjekti i email-it "Reset password".
- `rivendosja.html`: shablloni i email-it "Reset password" (kodi 6-shifror + butoni "Hape në app"). Tema e Karrierës (drejtimi D · Gjurmimi), tabela dhe stile inline, me version të errët për Apple Mail. Logoja `unaza-96.png` lexohet nga kjo repo publike (`main`), prandaj shablloni vendoset vetëm pasi PR-ja të jetë në `main`.

Nuk ka `supabase/config.toml` në repo (do t'i ndryshonte komandat e tjera të CLI-së, p.sh. `functions deploy`). Prandaj vendosen nga një dosje e përkohshme.

## Si vendosen (CLI, ~1 minutë)

Nga rrënja e repo-s, në PowerShell:

```powershell
$d = Join-Path $env:TEMP "karriera-auth"; New-Item -ItemType Directory -Force "$d\supabase\templates" | Out-Null
Copy-Item supabase\templates\auth.toml "$d\supabase\config.toml"; Copy-Item supabase\templates\rivendosja.html "$d\supabase\templates\"
npx supabase config diff --remote=mlnfamjdkmyszvxxhddr --workdir $d
npx supabase config push --remote=mlnfamjdkmyszvxxhddr --workdir $d
```

`config push` ndryshon vetëm vetitë që i deklaron skedari (diff-i i 10.12 tregoi 4: Redirect URLs, `otp_length` 8 → 6, subjekti, Site URL). Çdo gjë tjetër mbetet si është.

## Ose me dorë në dashboard

1. Authentication → URL Configuration: **Site URL** = `karriera://`. Te **Redirect URLs** shto `karriera://**` dhe `exps://**/--/fjalekalimi-i-ri` (mbaje `exp://**/--/fjalekalimi-i-ri`).
2. Authentication → Sign In / Providers → Email: **Email OTP Length** = 6, **Email OTP Expiration** = 3600.
3. Authentication → Emails → **Reset password**: subjekti `{{ .Token }} është kodi yt për fjalëkalim të ri`, trupi = përmbajtja e `rivendosja.html`.

## Pse

- APK-ja dërgon `redirect_to = karriera:///fjalekalimi-i-ri` (tri vija: kështu e ndërton `Linking.createURL` në një build). Lista kishte vetëm `karriera://fjalekalimi-i-ri`, kështu që Supabase e hidhte dhe përdorte Site URL-në `http://localhost:3000`.
- App-i s'ka faqe web, prandaj Site URL = vetë app-i. Kodi në email punon kudo (edhe kur email-i hapet në laptop); butoni punon vetëm në telefonin me app-in.

## Kujdes: dërgimi i email-eve

Pa SMTP tonin, Supabase u dërgon email vetëm anëtarëve të ekipit të organizatës dhe vetëm ~2 në orë për gjithë projektin. Për përdorues të vërtetë duhet SMTP i vetë (Authentication → Emails → SMTP Settings), p.sh. Resend ose një Gmail me App Password.
