# D-Forge — sklep internetowy, panel B2B i panel administracyjny

Działający prototyp (frontend) nowej strony i sklepu **D-Forge**, czyli elementów złącznych, kotew i systemów montażowych ze Słupska.
Projekt to statyczna aplikacja SPA w czystym HTML, CSS i JavaScript. Nie ma kroku budowania ani zależności, a dane trzyma w `localStorage` przeglądarki.

> **To jest wersja demonstracyjna.** Wszystkie dane, czyli produkty, ceny, stany, zamówienia, firmy i statystyki, są przykładowe i generowane przy pierwszym uruchomieniu.
> Przed startem produkcyjnym ceny, opisy, normy i teksty prawne (regulamin, polityka prywatności) musi zweryfikować klient.

---

## Szybki start

Aplikacja musi być serwowana przez HTTP, bo otwarcie `index.html` bezpośrednio z dysku (`file://`) może nie działać poprawnie.

Na macOS i Linux z Ruby:

```bash
ruby -run -e httpd . -p 8000
```

Z Pythonem:

```bash
python3 -m http.server 8000
```

Z Node.js:

```bash
npx serve .
```

Następnie otwórz:

- sklep: http://localhost:8000/index.html
- panel administracyjny: http://localhost:8000/admin.html

### GitHub Pages

1. Wrzuć zawartość folderu do repozytorium, tak żeby `index.html` był w katalogu głównym.
2. Wejdź w **Settings → Pages → Build and deployment → Deploy from a branch**, wybierz `main` i folder `/ (root)`.
3. Po minucie strona będzie dostępna pod `https://<użytkownik>.github.io/<repo>/`, a panel admina pod `.../admin.html`.

Plik `.nojekyll` jest już dodany. Routing działa na hashach (`#/sklep`), więc nie trzeba konfigurować przekierowań.

---

## Konta demonstracyjne

| Rola | E-mail | Hasło |
|---|---|---|
| Administrator (pełny dostęp) | admin@d-forge.com.pl | admin123 |
| Handlowiec (opiekun B2B) | k.wisniewska@d-forge.com.pl | demo123 |
| Magazyn | magazyn@d-forge.com.pl | demo123 |
| Klient B2B, grupa B (−18%) | zakupy@budmont.przyklad.pl | demo123 |
| Klient B2B, grupa C + ceny kontraktowe | biuro@solarpro.przyklad.pl | demo123 |
| Klient detaliczny | jan.kowalski@przyklad.pl | demo123 |

Na stronie logowania sklepu są przyciski szybkiego logowania kontami demo.
W panelu admina **Ustawienia → Przywróć dane demo** przywraca dane początkowe. To samo zrobi wyczyszczenie `localStorage`.

---

## Funkcje

### Strona firmowa (główna)
- Strona główna z sekcjami: hero, liczby, kategorie, bestsellery, „dlaczego my”, branże, korzyści B2B z porównaniem cen, fotowoltaika, proces zamówienia, FAQ, normy i kontakt.
- Podstrony: **O firmie**, **Oferta dla branż**, **Fotowoltaika**, **Normy i tabele** (DIN/ISO, klasy, momenty), **FAQ**, **Kontakt**, **Zapytanie ofertowe** (wycena), **Regulamin**, **Polityka prywatności**, **Dostawa i płatności**, **Zwroty i reklamacje**.
- SEO: meta i Open Graph, dane strukturalne JSON-LD (`Store`), semantyczne nagłówki, link „przejdź do treści”, baner cookies.

### Sklep
- Katalog 9 kategorii i ponad 30 rodzin produktów z setkami wariantów (rozmiar × długość, materiał, norma).
- Filtry: materiał, norma, rozmiar, dostępność. Sortowanie, widok siatki i listy, paginacja.
- Wyszukiwarka z podpowiedziami (obsługa klawiatury) i mega menu.
- Karta produktu: wybór wariantu, rabaty ilościowe (100 / 500 / 2000 szt.), opakowania, tabela wszystkich wariantów z szybkim dodawaniem, produkty powiązane.
- Koszyk: kupony rabatowe, pasek do darmowej dostawy, zapis jako lista zakupowa (B2B), eksport CSV.
- Checkout: osoba lub firma (walidacja NIP), dostawy liczone wagowo (InPost, kurier, paleta, odbiór osobisty), płatności (Przelewy24 jako symulacja, przelew, pobranie, odroczony termin dla B2B), numer PO, potwierdzenie zamówienia.
- Konto klienta: historia zamówień z ponownym zamówieniem, dane, zmiana hasła.

### Panel B2B
- Ceny **netto** i rabaty grupowe (A −10%, B −18%, C −26%) oraz **indywidualne ceny kontraktowe** dla wybranych SKU.
- Dashboard: obroty, wykres 6 miesięcy, kredyt kupiecki, opiekun handlowy, ostatnie zamówienia, najczęściej kupowane produkty.
- **Szybkie zamówienie**: wpisywanie SKU, wklejanie listy z Excela lub import CSV.
- Własny cennik z eksportem CSV, zamówienia ze statusem realizacji, **faktury** (podgląd i druk), listy zakupowe.
- **Bezpośredni kontakt z firmą**: wiadomości do opiekuna (temat, powiązane zamówienie, załącznik, pilne), wątki z odpowiedziami i licznik nieprzeczytanych.
- Dane firmy, adresy dostaw i użytkownicy firmy.
- Wniosek o konto B2B, aktywny dopiero po akceptacji w panelu admina.

### Panel administracyjny
- **Dashboard**: okres 7/30/90 dni, alerty, KPI z porównaniem okresów i sparkline'ami, przychód B2C vs B2B, statusy, top produkty, zaległe faktury.
- **Analityka**: sesje, źródła ruchu, lejek konwersji, skuteczność źródeł, przychód wg kategorii i regionów, mapa ciepła dzień × godzina, zestawienie miesięczne, najczęściej oglądane produkty.
- **Zamówienia**: filtry, zmiany statusów (także masowe), numer przesyłki, oznaczanie płatności, notatki wewnętrzne, historia, faktura, eksport CSV.
- **Produkty**: edytor z wariantami, masowa zmiana cen o %, aktywacja i dezaktywacja, import i eksport CSV (ceny i stany po SKU).
- **Magazyn**: niskie stany, dni zapasu, przyjęcie towaru, eksport dla dostawcy.
- **Klienci detaliczni** i **firmy B2B**: wnioski (akceptacja z grupą, limitem, terminem płatności i opiekunem), ceny kontraktowe, rozliczanie faktur.
- **Wiadomości**: skrzynka z filtrami, szablony odpowiedzi, statusy.
- **Kupony**, **użytkownicy i role** (admin / handlowiec / magazyn z ograniczonym dostępem), **ustawienia** (dane sklepu, dostawy, płatności, grupy, progi), **dziennik aktywności**, globalne wyszukiwanie.

---

## Struktura projektu

```
index.html              sklep + strona firmowa (SPA, routing #/…)
admin.html              panel administracyjny
assets/css/
  base.css              tokeny, przyciski, formularze, tabele, modale, wykresy
  site.css              strona, sklep, konto, B2B
  admin.css             panel administracyjny
assets/js/core/
  icons.js              ikony SVG i rendery produktów
  util.js               helpery (formatowanie, walidacja, modale, CSV, toasty)
  catalog.js            definicja katalogu i generator wariantów
  db.js                 warstwa danych (mock w localStorage) + dane startowe
  commerce.js           logowanie, ceny, koszyk, zamówienia, router
  charts.js             wykresy SVG (linie, słupki, donut, heatmapa)
  invoice.js            faktury (podgląd i druk)
assets/js/site/         layout, strony treściowe, sklep, konto, start aplikacji
assets/js/b2b/panel.js  panel B2B
assets/js/admin/        powłoka panelu, dashboard, analityka, pozostałe widoki
```

### Jak to działa
- Cała warstwa danych jest w `DF.db` (`list`, `find`, `insert`, `update`, `remove`). Żeby podłączyć prawdziwy backend, wystarczy podmienić te metody na wywołania API (REST lub GraphQL), a reszta aplikacji zostaje bez zmian.
- Zasady cen są w `DF.price.unit()`: cena katalogowa netto, potem cena kontraktowa, rabat grupy B2B i rabat ilościowy. Detal widzi ceny brutto (VAT 23%), B2B widzi netto.
- Po zmianie plików JS lub CSS podbij parametr `?v=` w `index.html` i `admin.html`. Inaczej przeglądarki mogą wczytać stare wersje z cache.
- Klucz danych w `localStorage` to `dforge_db_v5`. Zmiana wersji w `db.js` wymusza ponowne wygenerowanie danych demo.

---

## Przed wdrożeniem produkcyjnym

Ten prototyp pokazuje pełny zakres funkcji i UX. Do pracy na prawdziwych zamówieniach potrzebne są:

1. **Backend i baza danych**, np. Node.js/PHP + PostgreSQL/MySQL, albo WooCommerce lub Shopify jako silnik. Do tego REST API zgodne z metodami `DF.db`.
2. **Bezpieczne logowanie**: hasła hashowane (bcrypt lub argon2), sesje i tokeny po stronie serwera, uprawnienia sprawdzane na backendzie. W demo hasła są jawne w `localStorage`.
3. **Płatności**: integracja Przelewy24, PayU lub Tpay (w demo jest symulacja).
4. **Wysyłki**: InPost (Geowidget i API), kurier, generowanie etykiet.
5. **Faktury**: integracja z systemem księgowym lub ERP (np. Fakturownia, wFirma, Subiekt, Comarch) oraz KSeF.
6. **E-maile transakcyjne**: potwierdzenia, zmiany statusów, reset hasła.
7. **Analityka**: GA4, Google Ads, Meta Pixel. Statystyki w panelu powinny się liczyć z bazy.
8. **Treści**: prawdziwe zdjęcia produktów, ceny, stany magazynowe (najlepiej synchronizowane z ERP), regulamin i polityka prywatności zweryfikowane prawnie.

---

© D-Forge. Projekt przygotowany jako prototyp nowego sklepu internetowego.
