# D-Forge — sklep internetowy, panel B2B i panel administracyjny

Wersja wdrożeniowa: **Node.js + Express + MongoDB**, przygotowana pod **Railway**.
Sklep detaliczny, panel B2B z osobnymi cenami, panel administracyjny ze statystykami i analityką.

> **Płatności online działają w trybie testowym.** „Przelewy24” to na razie symulacja: zamówienie po kliknięciu „Zapłać” zmienia status na opłacone, ale żadne pieniądze nie są pobierane.
> Pozostałe płatności (przelew tradycyjny, pobranie, odroczony termin B2B) działają normalnie.

---

## Wdrożenie na Railway (krok po kroku)

1. **Wrzuć projekt na GitHub.** Zawartość tego folderu idzie do repozytorium, a `package.json` musi być w katalogu głównym.
2. **Railway → New Project → Deploy from GitHub repo**, wybierz repozytorium. Railway sam wykryje Node.js, zainstaluje zależności i uruchomi `npm start`.
3. **Dodaj bazę.** W projekcie kliknij **+ New → Database → MongoDB**.
4. **Ustaw zmienne.** Wejdź w serwis sklepu → zakładka **Variables** i dodaj:

| Zmienna | Wartość | Opis |
|---|---|---|
| `ADMIN_CODE` | długi, losowy kod, np. `Dfg-7Rk2-pQ9x-Ln4w` | **Wymagane.** Kod wejścia do panelu `/admin`. Min. 12 znaków. |
| `MONGO_URL` | `${{MongoDB.MONGO_URL}}` | Referencja do bazy. Wybierz ją z listy podpowiedzi w Railway. |
| `MONGO_DB` | `dforge` | Opcjonalnie: nazwa bazy. |
| `PAYMENTS_DEMO` | `true` | Tryb testowy płatności online. |
| `NODE_ENV` | `production` | |

5. **Settings → Networking → Generate Domain**, albo podepnij własną domenę, np. `sklep.d-forge.com.pl`.
6. **Liczba instancji: 1.** Zostaw `Replicas = 1`, bo serwer trzyma dane w pamięci i zapisuje je do MongoDB.
7. Po pierwszym starcie baza sama się wypełni: ustawienia sklepu, katalog produktów i kod `WITAJ10`. Nie ma żadnych przykładowych klientów ani zamówień.

**Panel administracyjny:** `https://twoja-domena/admin`. Logujesz się kodem z `ADMIN_CODE`.
Kod zmieniasz w Variables, a Railway sam zrestartuje serwis. W sklepie nie ma żadnego linku ani konta admina.

Railway sprawdza działanie serwisu pod adresem `/healthz` (ustawione w `railway.json`).

### Pierwsze kroki po wdrożeniu (panel /admin)

- **Ustawienia:** pełna nazwa firmy, NIP, **numer konta** (pokazuje się klientom przy przelewie), e-maile, koszty dostaw.
- **Produkty:** ceny i stany są startowe, więc ustaw prawdziwe. Najszybciej przez **Produkty → Eksport CSV**, poprawkę w Excelu i **Import CSV** (ceny i stany po SKU).
- **Użytkownicy i role → Dodaj opiekuna:** handlowcy, których przypisujesz firmom B2B. Klient widzi imię, telefon i e-mail opiekuna.
- **Kody rabatowe:** sprawdź `WITAJ10` albo dodaj własne.
- **Regulamin i polityka prywatności** mają treść poglądową. Przed startem musi je zweryfikować prawnik.

---

## Uruchomienie lokalne

Wymagany Node.js 20 lub nowszy.

```bash
npm install
```

```bash
ADMIN_CODE=lokalny-kod-123 npm start
```

Sklep będzie pod http://localhost:3000, a panel pod http://localhost:3000/admin.
Bez `MONGO_URL` dane zapisują się do pliku `data/dev-db.json`, co wystarcza do testów. Żeby użyć MongoDB lokalnie, ustaw `MONGO_URL=mongodb://localhost:27017`.

---

## Co działa

### Strona firmowa
Strona główna z sekcjami oraz podstrony: O firmie, Oferta dla branż, Fotowoltaika, Normy i tabele, FAQ, Kontakt, Zapytanie ofertowe (z załącznikiem), Regulamin, Polityka prywatności, Dostawa, Zwroty. Do tego SEO (meta, Open Graph, JSON-LD) i baner cookies.

### Sklep
- Katalog z filtrami, wyszukiwarka z podpowiedziami, karta produktu z wariantami i rabatami ilościowymi.
- Koszyk, kody rabatowe, dostawy liczone wagowo, zamówienie jako gość albo z konta, faktura na firmę z walidacją NIP.
- **Ceny, rabaty, koszt dostawy, limit kupiecki i stany magazynowe liczy serwer.** Klient nie może ich podmienić w przeglądarce.
- Konto klienta: historia zamówień, ponowne zamówienie, edycja danych, zmiana hasła.

### Panel B2B
- Wniosek o konto firmowe. Konto działa dopiero po akceptacji w panelu admina.
- Ceny netto z rabatem grupy (A/B/C) oraz **indywidualne ceny kontraktowe** dla wybranych SKU.
- Szybkie zamówienie (wklejanie z Excela lub CSV), własny cennik, zamówienia, faktury, płatność z odroczonym terminem w ramach limitu kupieckiego, listy zakupowe.
- **Bezpośredni kontakt z firmą:** wiadomości do opiekuna z załącznikiem, odpowiedzi widoczne w panelu.
- Adresy dostaw, użytkownicy firmy (administrator konta dodaje kupujących), zmiana hasła.

### Panel administracyjny (`/admin`)
- **Pulpit:** sprzedaż, KPI, alerty, wykresy. **Analityka:** wizyty, źródła ruchu, lejek, kategorie, miejscowości, godziny zakupów, oglądane produkty.
- **Zamówienia:** statusy (także masowo), numer przesyłki, płatności, notatki wewnętrzne, faktura do druku, eksport CSV.
- **Produkty i magazyn:** edytor z wariantami, import i eksport CSV, niskie stany, przyjęcia towaru.
- **Klienci:** lista, historia, blokada, **ustawienie nowego hasła** (np. gdy klient zapomni), eksport newslettera.
- **Firmy B2B:** wnioski, grupy, limity, terminy, opiekun, ceny kontraktowe, rozliczanie faktur.
- **Wiadomości:** kontakt, wyceny i B2B w jednym miejscu, z pobieraniem załączników.
- Kody rabatowe, opiekunowie handlowi, ustawienia sklepu, dziennik zdarzeń, kopia danych (JSON).

### Analityka
Sklep liczy ruch sam, anonimowo i bez zewnętrznych skryptów: wizyty, źródła (Google Ads, Google, Facebook, newsletter, polecenia, wejścia bezpośrednie), dodania do koszyka i wyświetlenia produktów. Źródło rozpoznaje po `gclid`, `utm_source`, `utm_medium` i stronie odsyłającej.

---

## Bezpieczeństwo

- Hasła klientów są hashowane (scrypt). Nikt ich nie widzi, także administrator.
- Sesja trzymana jest w ciasteczku `HttpOnly`, `SameSite=Lax` i `Secure` na HTTPS. Admin ma sesję 12 h, klient 30 dni.
- Kod do panelu porównywany jest w stałym czasie. Działają limity prób logowania, a nieudane próby trafiają do dziennika zdarzeń.
- Każdy użytkownik dostaje z serwera tylko swoje dane: klient swoje zamówienia, firma swoje ceny i rozmowy, a notatki wewnętrzne są ukryte.
- Nagłówki bezpieczeństwa: CSP, X-Frame-Options, nosniff, HSTS. `/admin` ma `noindex`, a `robots.txt` blokuje panel i API.
- Załączniki: tylko bezpieczne typy plików, maks. 5 MB. Pobrać je może administrator albo autor.

---

## Struktura projektu

```
server/
  index.js      serwer Express: API, pliki sklepu, /admin, nagłówki bezpieczeństwa
  core.js       logika API: logowanie, uprawnienia, zamówienia, B2B, zapisy z panelu
  store.js      MongoDB (dane w pamięci + zapis na bieżąco) lub plik lokalny
  pricing.js    wycena koszyka na serwerze (ten sam kod co w przeglądarce)
  seed.js       dane startowe: ustawienia, katalog, kod WITAJ10
public/
  index.html    sklep + strona firmowa (routing #/…)
  admin.html    panel administracyjny (serwowany pod /admin)
  assets/       CSS i JS (core, site, b2b, admin); ux.css + site/ux.js = warstwa UX 2.0
railway.json    start, healthcheck i restart na Railway
.env.example    lista zmiennych środowiskowych
```

Po zmianie plików w `public/assets` podbij parametr `?v=` w `index.html` i `admin.html`, żeby przeglądarki nie trzymały starej wersji.

---

## Wersja 2.0 – nowy wygląd i UX

Nowe pliki: `public/assets/css/ux.css` (warstwa wizualna i responsywność) oraz `public/assets/js/site/ux.js` (zachowania). Ładują się po dotychczasowych plikach, więc reszta kodu działa bez zmian.

**Telefon i tablet**
- Dolny pasek nawigacji: Start, Sklep, Szukaj, Koszyk (z licznikiem), Konto.
- Menu jako wysuwana szuflada: konto, kafelki kategorii, skróty i kontakt.
- Nagłówek chowa się przy przewijaniu w dół i wraca przy przewijaniu w górę.
- Filtry sklepu w panelu wysuwanym od dołu, z przyciskiem „Filtry” i liczbą aktywnych filtrów. Pasek sortowania przykleja się do góry.
- Produkty w dwóch kolumnach, kafelki kategorii w siatce 2×N.
- Na karcie produktu przyklejony pasek z ceną i przyciskiem „Do koszyka”, gdy główny przycisk zniknie z ekranu.
- Okna (np. „Dodano do koszyka”) otwierają się jako arkusz od dołu.
- Stopka z rozwijanymi sekcjami. Pola formularzy mają 16 px, więc iOS nie przybliża strony.
- Panel admina: wysuwane menu z przyciemnionym tłem, zamykane po wyborze pozycji lub klawiszem Esc. Kafelki i filtry dopasowane do wąskiego ekranu.

**Wygląd i ruch**
- Nagłówek naprawdę przykleja się do góry (wcześniej nie działało przez strukturę HTML) i ma efekt matowego szkła.
- Hero z siatką techniczną, unoszącymi się renderami i gradientowym nagłówkiem. Statystyki liczą się od zera.
- Karty i sekcje pojawiają się płynnie przy przewijaniu, a strony mają animację wejścia.
- Dopracowane przyciski, pola, cienie, stany najechania i fokusu. Normy i kody SKU pisane krojem JetBrains Mono.
- Animowany licznik koszyka po dodaniu produktu, przycisk „do góry”, szkielet ładowania zamiast pustej strony.

**Wygoda i dostępność**
- Skrót `/` przenosi do wyszukiwarki.
- Esc zamyka menu, filtry i okna. Okno modalne zamyka się przy przejściu na inną stronę.
- Całą kartę produktu można kliknąć. Przyciski i pola mają co najmniej 44 px wysokości.
- Szerokie tabele przewijają się poziomo zamiast rozpychać stronę.
- Animacje wyłączają się przy ustawieniu systemowym „ogranicz ruch”. Dodany styl wydruku.

---

## Do zrobienia w kolejnych etapach

1. **Prawdziwe płatności:** Przelewy24, PayU lub Tpay. Trzeba podmienić `payDemo` w `server/core.js` na rejestrację transakcji i webhook, a potem ustawić `PAYMENTS_DEMO=false`.
2. **E-maile transakcyjne** (potwierdzenie zamówienia, zmiana statusu, reset hasła linkiem), np. przez Resend lub SendGrid (API po HTTPS). Na razie odpowiedzi do klientów bez konta B2B wysyła się z własnej poczty (przycisk otwiera program pocztowy).
3. **InPost:** mapa paczkomatów (Geowidget) i generowanie etykiet.
4. **Faktury:** integracja z programem księgowym (Fakturownia, wFirma, Subiekt) i KSeF. Obecny podgląd faktury nie jest dokumentem księgowym.
5. **Kopie zapasowe MongoDB:** włącz backupy w Railway lub zrób regularny `mongodump`.
6. **Treści:** zdjęcia produktów, prawdziwe ceny i stany (najlepiej synchronizowane z ERP), dokumenty prawne.
