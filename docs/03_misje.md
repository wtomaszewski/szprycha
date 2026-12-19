# 03 — Misje

## Typy misji (archetypy)

| Typ | Mechanika | Napięcie | Czego uczy przy okazji |
|---|---|---|---|
| **Dostawa na czas** | Dojedź z A do B (lub A→B→C) przed upływem czasu | Timer, korki, światła | Pierwszeństwo, znaki, wybór drogi (DDR vs jezdnia) |
| **Delikatna przesyłka** | Pasek „wstrząsów” — gwałtowne hamowanie, krawężniki, kocie łby go napełniają | Precyzja | Płynna jazda, prędkość bezpieczna, wybór nawierzchni |
| **Wyścig z Turbo** | Rywal AI jedzie na skróty łamiąc przepisy | Kto zdobędzie więcej punktów, nie kto pierwszy | Że skróty się nie opłacają; wyprzedzanie, pierwszeństwo |
| **Pościg-pomoc** | Dogoń rowerzystę i zatrzymaj się obok, żeby oddać zgubę | Strzałka śledzi rowerzystę, który zaczeka po utracie kontaktu | Bezpieczne wyprzedzanie, omijanie, sygnalizacja |
| **Eskorta** | Jedziesz z Małym Frankiem / grupą AI, oni naśladują Ciebie | Twoje błędy powtarzają inni | Jazda w grupie, chodnik z opiekunem dziecka do 10 lat, sygnalizacja |
| **Detektyw znaków** | Znajdź i sfotografuj znaki (Album), wykryj znak, który „nie pasuje” | Szukanie, zagadka | Znaczenie znaków |
| **Przegląd przed jazdą** | Garaż: znajdź, czego brakuje w rowerze/stroju | Na czas, mini-gra | Wyposażenie obowiązkowe, kask |
| **Nocny kurs** | Misja po zmroku: bez świateł nie widać, a AI Cię nie widzi | Widoczność | Światła, odblaski, kamizelka |
| **Pogoda** | Deszcz/śnieg/silny wiatr/gołoledź | Zmiana przepisów w locie | Kiedy wolno jechać chodnikiem |
| **Pierwsza pomoc** | Scenka po upadku: kolejność działań w formie interaktywnej | Presja (spokojna) | Zabezpieczenie, 112, pozycja bezpieczna |
| **Plac manewrowy** | Tor zręcznościowy na czas z karami za błędy | Arcade | Praktyczna część egzaminu |
| **Konwój** | Prowadzisz kolumnę rowerów (max 15) | Koordynacja | Jazda w kolumnie, polecenia policjanta |

## Zdarzenia losowe w wolnej jeździe i misjach
Pojazd uprzywilejowany na sygnale · pieszy wchodzi na pasy · piłka wypada na jezdnię · drzwi auta otwierają się przed rowerzystą (zachowaj odstęp od zaparkowanych aut) · tramwaj podjeżdża na przystanek bez wysepki · dorożka na Starym Mieście · pawie/gołębie na ścieżce · roboty drogowe (znak A-14, objazd) · kolega proponuje „podwózkę na bagażniku” · rowerzysta AI jedzie pod prąd.

M4c udostępnia siedem zdarzeń z `ruleIds` oraz wymuszane ćwiczenie STOP. Pieszy, tramwaj i pojazd uprzywilejowany korzystają z tras i zachowań M3b. Drzwi mają punkt mocowania na zaparkowanym aucie, piłka wtacza się na jezdnię, a rowerzysta pod prąd jest osobno oznaczonym zagrożeniem i hamuje przed graczem. Regułę MAN-11 ćwiczą pytania w quizie, na egzaminie oraz w Łodzi i Zakopanem. Próba otwarcia SzprychaApp w ruchu wyświetla przypomnienie MAN-11. Kurier automatycznie odmawia podwózki na bagażniku. Komunikat nie wymaga reakcji gracza.

| `typ` | `ruleIds` |
|---|---|
| `pojazd_uprzywilejowany` | `PIER-07` |
| `pieszy_na_pasach` | `PIER-04`, `PIER-10`, `MAN-08` |
| `pilka_na_jezdni` | `MAN-08` |
| `drzwi_auta` | `MAN-06` |
| `tramwaj_bez_wysepki` | `MSC-02` |
| `kolega_podwozka` | `MAN-10` |
| `rowerzysta_pod_prad` | `MAN-08`, `GDZIE-03` |
| `roboty_drogowe` | `MAN-08`, `MAN-04` |
| `dorozka` | `MAN-04`, `MAN-12`, `MAN-08` |
| `ptaki_na_sciezce` | `MAN-08` |
| `cwiczenie_stop` | `ZNAK-STOP` |

W M14 znak A-14 przed skrzyżowaniem ostrzega o zwężeniu za skrzyżowaniem. SzprychaApp wskazuje kolejne punkty objazdu do następnego skrzyżowania, jeśli cel leży za robotami. Bez alternatywnej trasy zdarzenie nie wystąpi. Na starówkach Warszawy, Wrocławia, Krakowa i Gdańska można poczekać za dorożką lub bezpiecznie ją wyprzedzić. Na drodze dla rowerów i ciągu pieszo-rowerowym zwolnij, żeby paw lub gołębie zdążyły zejść z drogi.

Losowanie używa ziarna i stałego kroku symulacji. Pierwsze i kolejne losowania dzieli 60–90 s od startu lub poprzedniego losowego zdarzenia. W misji obowiązuje limit z sekcji `zdarzenia_losowe` w `content/balans.yaml`. Zdarzenia wymuszone przez scenariusz mają własne wyzwalacze i nie zużywają limitu. Rozpatruje tylko zdarzenia pasujące do miejsca, w którym gracz jedzie. Domyślne wagi są równe. Funkcja `EventWeight` przyjmuje `ruleIds` i identyfikator zdarzenia, dzięki czemu M5 może zwiększać szanse na reguły o najniższym mastery. Ziarno i wagi wpływają wyłącznie na losowanie.

---

## Schemat danych misji (`content/misje/<miasto>.yaml`)

```yaml
- id: WAW-A1-03
  miasto: warszawa
  akt: 1
  tytul: misje.WAW-A1-03.tytul          # klucz i18n
  zleceniodawca: pani_halina
  typ: dostawa_na_czas
  wymagania: { ranga_min: zoltodziob, misje_ukonczone: [WAW-A1-02] }
  start: { poi: warsztat_praga }
  cele:
    - { typ: dojedz, poi: bazar_praga, opis: misje.WAW-A1-03.cel1 }
    - { typ: odbierz, przedmiot: pierogi }
    - { typ: dojedz, poi: blok_haliny, limit_s: 180 }
  przesylka: { delikatna: false }
  warunki_porazki: [ czas_minal ]
  checkpointy: [ cp_bazar ]
  reguly_cwiczone: [ PIER-01, PIER-04, PIER-06, MSC-03, MAN-01 ]
  zdarzenia_wymuszone:
    - { typ: pieszy_na_pasach, przy: podejscie_do_zebry, regula: PIER-04 }
  par_s: 140                               # czas na 3 gwiazdki
  min_dobre_nawyki: 4
  nagrody: { zetony: 30, xp: 400, odblokuj: [naklejka_pierogi] }
  dialog_start: dialogi.WAW-A1-03.start
  dialog_koniec: dialogi.WAW-A1-03.koniec
```

`zdarzenia_wymuszone` gwarantują, że każde dziecko w misji spotka sytuację uczącą daną regułę (nie zostawiamy tego losowi).

`premia_czasowa: false` wyłącza punkty za czas i warunek czasowy trzeciej gwiazdki. Szkolenia i misje główne Zakopanego korzystają z tej opcji, aby wynik zależał od bezpiecznej jazdy. Czasy z pól `limit_s` działają niezależnie.

### Uruchamianie misji

- `mapa` wskazuje plik Tiled bez rozszerzenia (domyślnie wartość z `miasto`). Samouczki używają `akt: 0`. `start.kask_zapiety` określa stan kasku przed ruszeniem, a `ruch_ai: false` pozwala przećwiczyć manewr bez ruchu AI.
- Cele są wykonywane kolejno, po osiągnięciu obszaru POI. `zbierz_obwarzanka`, `zbierz_bursztyn`, `zbierz_szyszke`, `zbierz_rogala`, `zbierz_szpulke` i `zbierz_swierk` wymagają dojścia z rowerem do oznaczonej znajdźki i odpowiedzi na pytanie przypisane w warstwie `collectibles`. Zdobycz z profilu liczy się przy ponownym przejeździe. `odbierz` i `oddaj` bez własnego `poi` korzystają z ostatniego wskazanego POI. `wymagany_nawyk` wymaga werdyktu `good` dla wskazanej reguły w trakcie danego celu.
- `przeglad_garaz` otwiera przegląd u Kazika przed jazdą. Może wystąpić tylko na początku misji. Zegar trasy i symulacja czekają na zatwierdzenie wszystkich siedmiu miejsc.
- `przygotuj_rower` może być pierwszym celem misji lub następować bezpośrednio po przeglądzie. Do jego ukończenia trzeba zapiąć kask i włączyć obie lampy. Pole `wymagana_kamizelka: true` dodaje kamizelkę do wyposażenia konkretnego ćwiczenia. `start.zmrok: true` ustawia warunki ćwiczenia.
- `skrot.odcinek` wskazuje strefę Tiled objętą znakiem B-1 lub B-2 bez wyjątku dla rowerów. Za jazdę rowerem przez tę strefę silnik wystawia zwykły werdykt zgodnie z wagą reguły. Podsumowanie misji informuje o nielegalnym przejeździe i odjęciu premii za czas. Prowadzenie roweru pozostaje dozwolone.
- `wyscig.trasa_rywala` wskazuje polilinię Tiled w warstwie `race_routes`. Wynik rywala uwzględnia werdykty z jego przejazdu. Do zaliczenia wyścigu trzeba zdobyć od niego więcej punktów.
- `przesylka.delikatna` włącza pasek wstrząsów. Szybka jazda po nierównościach, ostre hamowanie i uderzenie w krawężnik podnoszą jego poziom między odbiorem a oddaniem. Balans wyznacza progi premii za płynność i zakończenia próby.
- Cel `sfotografuj` wymaga zatrzymania w obszarze `poi` i naciśnięcia przycisku zdjęcia. Pole `znak` wskazuje obiekt Tiled w tym obszarze. Zdjęcie zalicza cel w bieżącej próbie misji.
- `checkpointy` to kolejność POI zapisujących pozycję oraz liczbę ukończonych celów. POI prostokątny używa środka do odrodzenia, a punktowy jest osiągnięty w promieniu 1,5 m. Opcjonalne `heading` w Tiled określa kierunek po odrodzeniu w radianach zgodnie z ruchem wskazówek zegara od osi +X.
- Cel `wybor` otwiera scenę po zatrzymaniu w danym POI. Zawiera klucze pytania, odpowiedzi i wyjaśnienia oraz identyfikator reguły. Zła odpowiedź zamyka drogę do kolejnego kroku i nalicza jedną karę za pytanie. Gracz może poprawić wybór, a czas przejazdu stoi podczas rozmowy.
- `start.ulewa` włącza ulewę na czas misji, a `start.awaria_swiatel` wygasza sygnalizację. `towarzysze` określa liczbę rowerzystów jadących śladem gracza w eskorcie lub konwoju. Przy drobnym lub poważnym błędzie gra zapamiętuje regułę i klatkę trasy gracza. Kiedy pierwszy towarzysz odtworzy tę klatkę, grupa powtarza błąd raz, niezależnie od liczby rowerzystów. Powrót do punktu kontrolnego usuwa oczekujące błędy z porzuconego odcinka. Powtórzenie nie zmienia punktów ani gwiazdek.
- `limit_s` można podać dla całej misji lub dla etapu. Liczniki korzystają z czasu symulacji. Powrót do checkpointu po pominięciu wymaganego nawyku zachowuje zużyty czas obu limitów i wcześniejsze werdykty. Po porażce ponowienie tworzy nową próbę od `start.poi`, z początkowym wyposażeniem, zegarem, celami, zdarzeniami i wynikiem.
- `zdarzenia_wymuszone[].przy` wskazuje obiekt w `pois`, `triggers` lub `zones`. Build sprawdza typ zdarzenia, powiązanie z regułą i dostępność potrzebnej geometrii. Każdy wpis wyzwala się raz na próbę misji. Zajęte miejsce startu odkłada zdarzenie do kolejki. Nawigacja prowadzi do pominiętych wyzwalaczy przed ukończeniem ostatniego celu. Wyzwalacze działają również przy `ruch_ai: false`, które wyłącza ruch tła i losowanie w samouczku.

### Konsekwencje skrótów Turbo (M22)

Pierwszy błędny werdykt rywala przy znaku wskazanym w `wyscig.konsekwencja.przy` uruchamia zdarzenie. Gracz widzi komunikat z portretem Turbo także wtedy, gdy rywal wyjechał poza ekran. Podsumowanie pokazuje karę punktową za ten znak, już uwzględnioną w wyniku Turbo. Wygrywa gracz z większą liczbą punktów.

| Wyścig | Co robi Turbo | Strata czasu |
| --- | --- | --- |
| WAW-A1-04, most | Wjeżdża pod B-2 i zwalnia w korku. | 5 s |
| WAW-A3-06, stadion | Po wjeździe pod B-1 zatrzymuje się na 4 s na polecenie Oli i prowadzi rower do mety. | 19 s łącznie |
| WRO-A3-04, Odra | Za B-1 zsiada, zawraca i wraca z rowerem na drogę dla rowerów. | 3 s |

`do_punktu` to numer wierzchołka polilinii rywala, licząc od 1. Do tego miejsca Turbo pokonuje odcinek o `kara_s` sekund dłużej niż przy zwykłej prędkości. Postój `postoj_s` wlicza się w ten czas. Zlecenia dnia korzystają z tych samych ustawień trasy. Rywal ma osobny silnik zasad i nie stanowi przeszkody dla gracza. Powtórka i stop-klatka odczytują jego pozycję, kierunek, fazę ruchu, sposób poruszania się i komunikat z zapisanej klatki.

[Korek za mostem](screenshots/282-korek.png) · [Kara Turbo w wynikach](screenshots/282-wynik.png)

### Przejście do następnej misji kampanii (#152)

Po ukończeniu misji „Dalej” przywraca jazdę w miejscu zakończenia. Gra wybiera pierwszą nieukończoną główną misję dostępną po sprawdzeniu wymagań i rangi. Pierwszeństwo ma niższy akt, a w obrębie aktu obowiązuje kolejność w danych. Akt 0 obejmuje treningi, które odblokowują właściwą kampanię. Misje na innej mapie mają przycisk przejścia.

Nawigacja kończy się po zatrzymaniu w `start.poi`. Gracz widzi zleceniodawcę i `dialog_start`, a przyjęcie zachowuje położenie i kierunek roweru oraz stosuje ustawienia `start`. Podczas dojazdu działa silnik zasad i zapis nawyków. Punktacja, zegar i warunki porażki kolejnej misji zaczynają obowiązywać po przyjęciu. Gra odtwarza prowadzenie z postępu i miejsca zakończenia poprzedniej misji. Po ostatniej misji miasta można otworzyć egzamin próbny lub wybrać kolejne miasto.

---

## Kolekcje w wolnej jeździe (M19)

Wybierz **Wolna jazda → Warszawa** (Syreni skarb, 10 syrenek) albo **Wrocław** (100 krasnali). Zsiądź z roweru klawiszem `X` lub przyciskiem na ekranie i podejdź z rowerem do figurki. Każde miejsce ma stałe pytanie z banku. Po błędzie zobaczysz wyjaśnienie. Możesz odejść i wrócić bez straty punktów, spadku opanowania reguły ani limitu prób. Po poprawnej odpowiedzi syrenka opowie ciekawostkę o okolicy.

Album pokazuje oba liczniki. Znalezione figurki dostają znacznik na mapie i minimapie. Pierwsze trzy krasnale są wspólne z WRO-A1-01. Jeżeli masz już krasnala, w misji wystarczy dotrzeć do jego punktu. Za komplet profil dostaje raz **Syreni Śpiew** (40 żetonów) lub **Krasnologię** (100 żetonów) oraz XP według `balans.yaml`. Zapis v20 zachowuje odkrycia z v19, także kompletną kolekcję.

## Zlecenia dnia

SzprychaApp pokazuje trzy oferty w Wolnej jeździe oraz w kampanii po ukończeniu wszystkich głównych misji danego miasta. Dzień według lokalnego kalendarza, miasto i zapisane ziarno profilu wyznaczają losowanie. W pierwszej ofercie pierwszeństwo mają reguły o najniższej łącznej wartości mastery reguły i modułu. Pozostałe oferty są ważone mastery i mają inne archetypy oraz trasy.

Jeśli w pierwszej lub ważonej ofercie wypadnie KASK-01, WYP-01, WYP-02, WYP-03 albo KONTROLA-01, zlecenie zaczyna się od przeglądu u Pana Kazika (#256). Dotyczy to dziennych dostaw, odbiorów i wyścigów oraz nowych zestawów [Sezonu](04_punktacja_rankingi.md#legenda-szprychy-i-sezon-234). Dopisek w ofercie zapowiada przegląd. Ziarno zlecenia wyznacza usterki, wśród których zawsze jest jedna związana z wybraną regułą. Powtórzenie tego samego zlecenia daje ten sam układ.

[Oferta w SzprychaApp](screenshots/256-zlecenie.png) · [Przegląd na telefonie](screenshots/256-garaz.png)

Katalog powstaje podczas budowania gry na podstawie kierunkowego grafu pasów, ścieżek i punktów na mapach Tiled. Każdy odcinek i cała złożona trasa przechodzą symulację w silniku reguł, z kontrolą geometrii, kierunku, zatrzymania na STOP, świateł i zapór. Do katalogu trafiają wyłącznie przejazdy bez naruszeń. Zlecenia odbywają się bez losowych zdarzeń i ruchu tła, dzięki czemu gracz może odtworzyć sprawdzony przejazd. Przy przejściach wymagających prowadzenia roweru wskazówka w HUD przypomina o zsiadaniu.

Generator wybiera dostawę, odbiór, eskortę, fotografowanie znaku, zbieranie przedmiotów, wyścig punktowy lub delikatną przesyłkę. Zlecenia nocne zaczynają się od przygotowania kasku i świateł. Pierwszą pomoc ćwiczy się przy bezpiecznym postoju na podstawie pytań z banku gry. Opisy składają się z szablonów w `i18n/pl.json`, które podstawiają miejsce, przedmiot i nadawcę. Całość działa offline.

Premię czasową w Zleceniach dnia otrzymuje się za przejazd bez błędów. W wyścigu liczą się punkty, a naruszenie zasad kończy próbę. Oznaczony skrót pojawia się w podsumowaniu tak jak w M4d. Wynik Turbo ma pułap poniżej punktów gwarantowanych przez ukończenie legalnej trasy w czasie `par_s`. Ukończone zlecenia zasilają reputację oraz mastery. Zapis profilu i ranking kampanii zachowują osobne identyfikatory kampanii.

[SzprychaApp przed zmianą](screenshots/102-szprychaapp-przed.png) · [SzprychaApp ze Zleceniami dnia](screenshots/102-szprychaapp-po.png)

### Fikcyjni zleceniodawcy

Miasto i identyfikator startowego POI wyznaczają tego samego klienta niezależnie od dnia, profilu gracza i rodzaju zlecenia. Gdy punkt wraca w ofercie, wraca także klient. Imię, przydomek, zawód i cecha pochodzą z autorskich list w `content/zleceniodawcy.yaml`. Generator odrzuca wykluczone połączenia po ujednoliceniu wielkości liter, polskich znaków i separatorów. Postacie i ich wiek są fikcyjne.

SzprychaApp pokazuje imię, przydomek, wiek, zawód i cechę klienta. Dialog przed przejazdem i po ukończeniu zlecenia pokazuje jego portret. W Wolnej jeździe klienci czekają w pobliżu punktów startowych aktualnych ofert. Podczas zlecenia przy jego POI stoi wybrana postać. Katalog wyznacza miejsce poza jezdnią, trasami rowerowymi i przejściami. Jeśli punkt wypada na środku mostu, klient może czekać na brzegu.

[SzprychaApp przed i po](screenshots/103-telefon-przed-po.webp) · [NPC przy POI przed i po](screenshots/103-poi-przed-po.webp) · [Dialog ze zleceniodawcą](screenshots/103-dialog.webp)

### Wątki fabularne

Ukończenie zwykłego Zlecenia dnia bez naruszeń otwiera pierwszy wątek w danym mieście. SzprychaApp udostępnia po kolei „Zgubioną paczkę”, „Sąsiedzką pomoc”, „Przygotowania do festynu” i „Tajemniczy znak”. Każdy wątek składa się z 3–5 etapów. Wybór tras jest deterministyczny i zależy od ziarna zapisanego przy odblokowaniu. Zmiana dnia lub mastery nie zmienia trwającego wątku.

We wszystkich etapach wraca klient z punktu startowego pierwszego zlecenia. Opisy i dialogi pochodzą z szablonów i18n. Kolejne etapy mają różne cele, a sprawdzony legalny przejazd trwa w każdym z nich co najmniej 3 sekundy dłużej niż w poprzednim. Generator dobiera ćwiczenia z co najmniej trzech modułów. Naruszenie przepisów przerywa próbę. Pytania zadawane podczas postoju można poprawić przed dalszą jazdą.

Finał przyznaje 8–12 żetonów i naklejkę do kolekcji, raz na wątek w każdym mieście. Profil w wersji 10 zapisuje ziarno, liczbę ukończonych wątków i bieżący etap osobno dla Warszawy i Wrocławia. Migracja z wersji 9 dodaje pusty stan wątków i zachowuje dotychczasowe dane profilu.

[SzprychaApp przed zmianą](screenshots/104-szprychaapp-przed.png) · [SzprychaApp z odblokowanym wątkiem](screenshots/104-szprychaapp-po.png)

---

## Lista misji MVP — WARSZAWA

| ID | Tytuł | Typ | Dzielnica | Reguły (główne) |
|---|---|---|---|---|
| WAW-T-01 | Witaj w Szprysze | samouczek | Miasteczko | sterowanie, KASK-01, ZNAK-STOP |
| WAW-T-02 | Przegląd u Kazika | przegląd | Miasteczko | KASK-01, WYP-01..05, KONTROLA-01 |
| WAW-A1-01 | Pierwszy kurs: klucze dla sąsiada | dostawa | Praga | PIER-01, MSC-03 |
| WAW-A1-02 | Bazar i bramy | dostawa | Praga | PIER-06, MAN-01, MAN-07 |
| WAW-A1-03 | Pierogi dla Pani Haliny | dostawa na czas | Praga | PIER-01, PIER-02, MAN-01 |
| WAW-A1-04 | Turbo rzuca wyzwanie | wyścig | Praga→Stare Miasto (most) | MAN-04, GDZIE-06, PIER-04 |
| WAW-A1-05 | Turyści na Starówce | delikatna przesyłka | Stare Miasto | GDZIE-07, GDZIE-05, MAN-08 |
| WAW-A1-06 | Błyskawica na znaku | detektyw znaków | Stare Miasto | ZNAK-*, SYG-03 |
| WAW-A2-01 | Części dla sygnalizacji | dostawa na czas | Śródmieście (PKiN) | SYG-01, SYG-02, PIER-09 |
| WAW-A2-02 | Zielona strzałka | wyzwanie | Śródmieście | ZNAK-S2, PIER-04 |
| WAW-A2-03 | Przystanek bez wysepki | dostawa | Śródmieście | MSC-02, PIER-09 |
| WAW-A2-04 | Delikatna przesyłka Profesora | delikatna | Powiśle (planetarium) | GDZIE-01, GDZIE-08, MAN-04 |
| WAW-A2-05 | Nocny kurs bulwarami | nocny | Bulwary | MSC-04, WYP-04, WYP-05 |
| WAW-A2-06 | Detektyw na moście | detektyw | Most Świętokrzyski | GDZIE-01, GDZIE-02, ZNAK-C13 |
| WAW-A3-01 | Ulewa w Łazienkach | pogoda | Łazienki | GDZIE-04, GDZIE-05, GDZIE-09 |
| WAW-A3-02 | Z Frankiem do parku | eskorta | Łazienki/Mokotów | GDZIE-10, GDZIE-08, MAN-01 |
| WAW-A3-03 | Pociąg do kryjówki | dostawa | Przejazd kolejowy | MSC-01, MAN-04 |
| WAW-A3-04 | Turbo na czerwonym | pierwsza pomoc | Śródmieście | PP-01..04, SYG-01 |
| WAW-A3-05 | Klucz systemu | konwój | Łazienki→Stadion | MSC-05, SYG-03, PIER-07 |
| WAW-A3-06 | Rowerowe Święto | finał (wyścig punktowy) | Stadion Narodowy | wszystkie (miks) |

### Poboczne Warszawa

W SzprychaApp jest siedem zleceń pobocznych z M20a (#266) i M20b (#267). Każde odblokowuje się po jednej misji fabularnej i nie jest wymagane do ukończenia kampanii. Błąd drogowy kończy próbę bez punktów i gwiazdek.

| Zlecenie | Po misji | Zadanie | Reguły główne |
|---|---|---|---|
| [WAW-B-01 · Zapiekanka na gorąco](screenshots/266-WAW-B-01.png) | WAW-A1-06 | Z budki na Pradze przez most i światła do odbiorcy na Powiślu. Na trzy gwiazdki jest 180 s, na dostawę 260 s. | PIER-02, GDZIE-01, SYG-01 |
| [WAW-B-02 · Pawie mają pierwszeństwo?](screenshots/266-WAW-B-02.png) | WAW-A2-04 | W Łazienkach przewieź porcelanowe jajko bez wstrząsów. Poprowadź rower obok pawi i spacerowiczów. | GDZIE-11, PIER-04, MAN-08 |
| [WAW-B-03 · Neonowa noc na Pradze](screenshots/266-WAW-B-03.png) | WAW-A2-05 | Włącz obie lampki przed nocnym kursem od bramy przez bazar do warsztatu. | MSC-04, WYP-04, WYP-05 |
| [WAW-B-04 · Kibice na moście](screenshots/266-WAW-B-04.png) | WAW-A1-05 | Zwróć szalik pod stadionem. Prowadź rower chodnikiem obok kibiców i po obu zebrach. | PIER-04, GDZIE-05, GDZIE-06 |
| [WAW-B-05 · Sprint przez stacje](screenshots/267-WAW-B-05.png) | WAW-A2-03 | Odbierz plany na stacji Zachód. Poczekaj na zielone i dostarcz je do Centrum. Zabierz rozkłady na stację Wschód i ustąp pieszym przy wysepce. | GDZIE-01, GDZIE-02, PIER-10, SYG-01 |
| [WAW-B-06 · Kurier do planetarium](screenshots/267-WAW-B-06.png) | WAW-A2-04 | Przewieź soczewkę po nierównym odcinku bulwarów. Zjedź na ciąg pieszo-rowerowy, zsiądź przed widzami i poprowadź rower do wejścia. | MAN-08, GDZIE-05, GDZIE-11 |
| [WAW-B-07 · Wyzwanie: Rondo ×5 bez błędu](screenshots/267-WAW-B-07.png) | WAW-A1-03 | Przy A-7 ustąp autu na praskim rondzie i wjedź za nim. Zrób pięć okrążeń. Prawą ręką zasygnalizuj tylko zjazd w stronę bazaru. | PIER-08, MAN-01 |

W B-02 i B-04…07 wyłączono premię za czas. „Sprint przez stacje” nie ma limitu czasu. Czekanie na światłach i przed zebrą nie kosztuje gwiazdek.

W B-02, B-04 i B-06 pole `strefa_prowadzenia` wskazuje obszar POI i grupę widoczną na trasie. Trzeba zsiąść przed grupą i przejść z rowerem cały odcinek. To warunek zlecenia. Za wsiadanie w tłumie gra przerywa próbę bez przypisywania dodatkowego wykroczenia.

„Syreni skarb” działa w wolnej jeździe od M19 jako kolekcja dziesięciu syrenek. To ósme zadanie poboczne Warszawy.

## Lista misji MVP — WROCŁAW

| ID | Tytuł | Typ | Dzielnica | Reguły (główne) |
|---|---|---|---|---|
| WRO-T-01 | Krasnal, który mówi | samouczek | Miasteczko → Rynek | sterowanie, KASK-01, GDZIE-06 |
| WRO-T-02 | Przegląd u Kazika (Wrocław) | przegląd | Miasteczko | WYP-*, KONTROLA-01 |
| WRO-A1-01 | Pierwsze krasnale | kolekcja | Rynek | GDZIE-07, GDZIE-05 |
| WRO-A1-02 | Kwiaty z placu Solnego | delikatna | Rynek | MAN-08, GDZIE-05 |
| WRO-A1-03 | Gołębi alarm | dostawa na czas | Rynek→Ostrów | PIER-04, GDZIE-06 |
| WRO-A1-04 | Zapałki dla Latarnika | dostawa na czas | Ostrów Tumski | PIER-02, MAN-03 |
| WRO-A1-05 | Kiedy zgasną latarnie | nocny | Ostrów Tumski | MSC-04, WYP-04, WYP-05 |
| WRO-A1-06 | Most Tumski i kłódki | detektyw znaków | Ostrów/Wyspy | ZNAK-A7, ZNAK-D1 |
| WRO-A2-01 | Wokół Hali Stulecia | dostawa | Hala Stulecia | PIER-08 (rondo), GDZIE-01 |
| WRO-A2-02 | Karma dla pingwinów | delikatna | Zoo/Afrykarium | GDZIE-11 (ciąg pieszo-rowerowy), GDZIE-08 |
| WRO-A2-03 | Pociąg o 12:05 | dostawa na czas | Dworzec Główny | PIER-09, MSC-02, SYG-01 |
| WRO-A2-04 | W cieniu Sky Tower | wyzwanie | Południe | MAN-03, GDZIE-02, PIER-03 |
| WRO-A2-05 | Pas dla rowerów | detektyw | Południe | GDZIE-02, ZNAK-P23 |
| WRO-A2-06 | Ślady gangu | pościg-pomoc | Południe→Zachód | MAN-04, MAN-05 |
| WRO-A3-01 | Za przejazdem | dostawa | Zachód | MSC-01, GDZIE-03b |
| WRO-A3-02 | Obwodnica? Nie tędy! | wyzwanie | Zachód | GDZIE-09, ZNAK-B9 |
| WRO-A3-03 | Wiatr od Odry | pogoda | Bulwary | GDZIE-04 |
| WRO-A3-04 | Wielki Wyścig Odrzański | wyścig | Bulwary | MAN-04, GDZIE-08, PIER-05 |
| WRO-A3-05 | Upadek na bulwarze | pierwsza pomoc | Bulwary | PP-01..04 |
| WRO-A3-06 | Parada Krasnali | konwój/finał | → Rynek | MSC-05, SYG-03, wszystkie |

**Poboczne Wrocław (9):** 100 krasnali (kolekcja w wolnej jeździe, każdy krasnal = mini-zagadka drogowa) · Fontanna o zmroku (nocny) · Mostowy maraton (12 mostów, wąskie przejazdy) · Dworcowy kurier (wielopunktowa) · Kontraruch na Nadodrzu (B-2 + T-22) · Lody na Wyspie Słodowej (na czas) · Japoński Ogród (delikatna, piesi) · Wyzwanie: Rondo ×5 bez błędu · Szklanka na chodniku (pogoda: gołoledź).

**WRO-B-08 · Szklanka na chodniku** (po WRO-A3-03, `start.pogoda: gololedz`, reguły GDZIE-04, GDZIE-05, MAN-08). Na oblodzonej ulicy przy Rynku wolno wyjątkowo jechać chodnikiem: w tempie kroku i z pierwszeństwem pieszych. Wylot ulicy Nadodrze trasa pokonuje, prowadząc rower. Zdarzenie `piesi_na_chodniku` wypuszcza pieszych z trasy `piesi-oblodzony-chodnik`, a za szybkie mijanie daje GDZIE-05. Dialog końcowy radzi, żeby przy bardzo śliskiej nawierzchni prowadzić rower albo zostawić go w domu. Przy gołoledzi hamowanie jest dłuższe (`balans.silnik.przyczepnosc.ice = 0.35`), a oprawę wiatru i lodu opisuje `docs/06` §10.

### Pościg-pomoc we Wrocławiu (M23)

W [WRO-A2-06 „Ślady gangu”](screenshots/286-poscig-pomoc.png) Kuba gubi mapę. Jedź za nim drogą dla rowerów od przejazdu na Południu do zakrętu na Zachodzie. Strzałka pokazuje Kubę, a kwadrat oznacza punkt kontrolny `zachod-od-centrum`. W tym miejscu zdarzenie `start_finalu` wyświetla wskazówkę `misje.WRO-A2-06.odstep` o odstępie i sygnalizowaniu manewrów. W wyścigach pozostaje komunikat o punktach za bezpieczną jazdę. Zatrzymaj się na DDR w odległości do 2,5 m od Kuby, żeby oddać mapę. W podziękowaniu Kuba wskazuje kryjówkę za torami.

Jedyny cel misji `poscig_pomoc` ma typ `dogon`. Pola `postac`, `trasa` i `odleglosc_m` wskazują rowerzystę, polilinię z warstwy `race_routes` i promień spotkania w metrach. `prowadz` i `opis` wskazują instrukcje przed zdarzeniem i po nim. Kuba jedzie z prędkością 3,8 m/s, czeka na zielone, ustępuje pieszym i sygnalizuje skręt ręką. Przy odstępie ponad 15 m zaczeka w najbliższym punkcie trasy, a na końcu czeka bezterminowo.

Nie ma limitu czasu ani premii za tempo (`premia_czasowa: false`). Warto zachować odstęp przy omijaniu i wyprzedzaniu (MAN-04, MAN-05). Wjazd na czerwonym kończy próbę, a skrót chodnikiem kosztuje punkty i trzecią gwiazdkę.

### Skróty we Wrocławiu (M21a)

M24c dodaje do sześciu skrótów z M21a dwa przejścia przed odbiorem przesyłki. Skrót ma teraz 8 z 28 misji Wrocławia (29%). Na obu końcach każdego przejścia stoi B-1 bez wyjątku dla rowerów. Wjazd rowerem oznacza błąd drobny (`ZNAK-B1`), utratę 150 punktów, całej premii za czas i szansy na trzecią gwiazdkę. Wolno zsiąść i przeprowadzić rower.

| Misja | Odcinek z B-1 | Trasa na trzy gwiazdki |
|---|---|---|
| [WRO-A1-02](screenshots/275-solny.png) | `wro-skrot-solny` między kamienicami | Poprowadź rower zachodnią stroną Rynku do Dzwoneczka. |
| WRO-A1-03 | `wro-skrot-nadodrze` za zebrą | Po przejściu przez zebrę dojdź do drogi dla rowerów i skręć na bulwar. |
| [WRO-A1-04](screenshots/296/ostrow.png) | `wro-skrot-ostrow` między domami na Ostrowie Tumskim | Objedź oficynę od północy. Przeprowadź rower po zapałki, zasygnalizuj skręt w prawo i wjedź na drogę dla rowerów przy moście. |
| [WRO-A2-01](screenshots/275-kladka.png) | `wro-skrot-kladka` nad Odrą | Po zjeździe z ronda skorzystaj z mostu na zachód od kładki. |
| WRO-A2-02 | `wro-skrot-zoo` przy stawie | Jedź dalej ciągiem pieszo-rowerowym, potem poprowadź rower do wejścia do Afrykarium. |
| [WRO-A2-03](screenshots/296/bilet.png) | `wro-skrot-bilet` między magazynami na Południu | Objedź magazyn od północy. Drogą dla rowerów jedź na południe po bilet i zaczekaj na zielone. Za końcem drogi dla rowerów prowadź rower do dworca i przepuść pasażerów tramwaju. |
| [WRO-A3-02](screenshots/275-wynik.png) | `wro-skrot-zachod` przy obwodnicy | Od znaku B-9 poprowadź rower na północ do bocznej drogi i jedź nią na wschód. |
| WRO-A3-06 | `wro-skrot-ratusz` przy Rynku | Po powrocie z południa przejdź chodnikiem wzdłuż północnej krawędzi Rynku. |

## Kampania — KRAKÓW

| Etap | Misje | Ćwiczenia |
|---|---|---|
| Szkolenie | `KRA-B-01` Wieczorny spacer po Rynku · `KRA-B-02` Kontrapas na Kazimierzu · `KRA-B-03` Pomoc na bulwarach | Przygotowanie roweru, B-9, kontrapas, osobna sygnalizacja rowerowa oraz bezpieczeństwo przy udzielaniu pomocy |
| Akt 1 | `KRA-A1-01` Zaproszenia pod Plantami · `KRA-A1-02` Obwarzanki z zagadką · `KRA-A1-03` Latarenka dla Smoka · `KRA-A1-04` Zdjęcia dla Oli · `KRA-A1-05` Koperta przez zebrę | Strefa zamieszkania, objazd B-1, zagadki, ostrożna jazda po kostce, zdjęcia znaków na postoju oraz prowadzenie roweru przez zebrę |
| Akt 2 | `KRA-A2-01` Plan Kazimierza · `KRA-A2-02` Boczne przejście · `KRA-A2-03` Dzwonek bez wysepki · `KRA-A2-04` Sygnał nad Wisłą · `KRA-A2-05` Znak przed rondem | Kontrapas, sygnalizacja, wysiadający pasażerowie, lampki po zmroku i pierwszeństwo na rondzie z A-7 |
| Akt 3 | `KRA-A3-01` Część zza torów · `KRA-A3-02` Pomoc dla Turbo · `KRA-A3-03` Objazd pod Kopcem · `KRA-A3-04` Klucz za STOP-em · `KRA-A3-05` Festyn bez zakłóceń | Pobocze i zapory, pierwsze kroki pomocy i symulacja rozmowy z 112, pełne zatrzymanie na STOP-ie, objazd B-1 i jazda w kolumnie |

### Skróty w Warszawie i Krakowie (M24a)

Po dodaniu pięciu przejść skróty ma 8 z 27 misji Warszawy i 6 z 18 misji Krakowa. Na obu końcach każdego nowego przejścia stoi B-1 bez wyjątku dla rowerów. Możesz zsiąść i przeprowadzić rower. Wjazd rowerem oznacza błąd drobny (`ZNAK-B1`), 150 punktów kary, utratę premii za czas i najwyżej dwie gwiazdki.

| Misja | Odcinek z B-1 | Trasa na trzy gwiazdki |
|---|---|---|
| WAW-A1-02 | `waw-skrot-bazar` za szkołą | Po dostawie na bazar jedź na zachód do skrzyżowania na osiedlu. Zasygnalizuj skręt w lewo i jedź na południe obok szkoły. |
| [WAW-A2-01](screenshots/292/planetarium.png) | `waw-skrot-planetarium` przy planetarium | Po powrocie spod pałacu przeprowadź rower na zachód chodnikiem po północnej stronie alei. Na drodze dla rowerów skręć na północ. |
| WAW-A3-03 | `waw-skrot-kolej` na wschód od stacji | Na końcu ulicy jedź południowym objazdem wzdłuż wschodniej krawędzi przejścia. Skręć na zachód i przed torami zaczekaj, aż zgasną czerwone światła. |
| KRA-A1-05 | `krk-skrot-wawel` za zebrą | Przeprowadź rower przez zebrę i idź dalej chodnikiem na wschód. Skręć na południe przy bramie Wawelu. |
| [KRA-A2-01](screenshots/292/kazimierz.png) | `krk-skrot-plac` na Kazimierzu | Jedź kontrapasem do końca, zasygnalizuj skręt w lewo i dojedź drogą dla rowerów do przejazdu. Zaczekaj na zielone. |

W każdym mieście porada `driving.shortcutHint` pojawia się raz, przy pierwszym zbliżeniu na 12 m do skrótu z B-1 w aktywnej misji. Inne znaki i ustawienie wskazówek dopiero na mecie wyłączają tę poradę.

## Kampania — GDAŃSK

| Etap | Misje | Ćwiczenia |
|---|---|---|
| Szkolenie | `GDA-B-01` Kładka przy Żurawiu · `GDA-B-02` Promenada w Brzeźnie · `GDA-B-03` Wiatr i piasek · `GDA-B-04` Zielone w stronę stoczni | Kask, światła, prowadzenie roweru przy B-9, pierwszeństwo pieszych na ciągu wspólnym, bezpieczeństwo po upadku, prędkość na piasku oraz S-6 |
| Akt 1 | `GDA-A1-01` Latarenki na Długi Targ · `GDA-A1-02` Bursztynowa układanka · `GDA-A1-03` Trzy błyski Żurawia | Delikatna dostawa po kostce i objazd B-1, trzy zagadki drogowe i prowadzenie roweru na kładce po zmroku |
| Akt 2 | `GDA-A2-01` Zapis sygnału · `GDA-A2-02` Przystanek nad Motławą · `GDA-A2-03` Wtyk zza torów | Sprawdzenie, czy przejazd rowerowy jest wolny, ustąpienie wysiadającym na przystanku bez wysepki, jazda poboczem i oczekiwanie na otwarcie zapór |
| Akt 3 | `GDA-A3-01` Obudowa na wietrze · `GDA-A3-02` Pomoc dla Turbo · `GDA-A3-03` Światło nad stocznią | Prędkość i objazd na zapiaszczonej drodze, bezpieczna reakcja po upadku i rozmowa z 112, przejazd kolumny otwartą alejką |

## Kampania — WIEŚ I LAS

Kampania i Wolna jazda używają tych samych identyfikatorów szkoleń. Po `WIE-B-01`–`WIE-B-04` SzprychaApp odblokowuje sześć misji głównych.

| Akt | Misje | Ćwiczenie |
| --- | --- | --- |
| 1 | `WIE-A1-01`–`WIE-A1-02` | Dostawa do szkoły prawym poboczem, odstęp przy wyprzedzaniu i trzy zagadki na dziedzińcu. |
| 2 | `WIE-A2-01`–`WIE-A2-02` | Postój i bezpieczny wjazd na niestrzeżony przejazd oraz powrót o zmroku w kasku, z lampkami i kamizelką. |
| 3 | `WIE-A3-01`–`WIE-A3-02` | Pierwsza pomoc przy drodze gruntowej, włączenie się do ruchu z gospodarstwa i objazd odcinka z B-1. |

### Zdarzenia wymuszone we Wsi i lesie (M21b)

| Misje | Zdarzenie i punkt na mapie | Co ćwiczy gracz |
| --- | --- | --- |
| `WIE-B-01`, `WIE-A1-01` | `cwiczenie_trasy` przy `wie-pobocze-start` | Jedzie prawym, przejezdnym poboczem (`GDZIE-03b`). Piesi idą lewą stroną względem swojego kierunku ruchu. |
| `WIE-B-02`, `WIE-A2-01` | `przejazd_kolejowy` przy `wie-stop-przed-torami` | Przed przejazdem bez zapór i świateł zatrzymuje się w ramach ćwiczenia, sprawdza obie strony i przejeżdża bez postoju na torach (`MSC-01`). |
| `WIE-B-03`, `WIE-A2-02` | `kontrola_swiatel` przy `wie-noc-start` | Przed ruszeniem włącza obie lampki. Zdarzenie wskazuje przednią lampkę (`WYP-04`) w ramach ćwiczenia widoczności (`MSC-04`). |
| `WIE-B-04`, `WIE-A3-02` | `czytaj_oznakowanie` przy `wie-brama` | Przy wyjeździe z gospodarstwa sprawdza oznakowanie i omija skrót z zakazem ruchu (`ZNAK-B1`). |
| `WIE-A3-01` | `po_zdarzeniu` przy `wie-pole-pomoc` | Zatrzymuje się w bezpiecznym miejscu, zanim podejdzie do rowerzysty (`PP-01`). |

**Wyjątek od zasady 2** obejmuje wyłącznie `WIE-A1-02`. Gracz prowadzi rower po szkolnym dziedzińcu bez ruchu AI. Trzy szyszki uruchamiają obowiązkowe zagadki o pieszych na poboczu (`GDZIE-12`) i odstępie kierowcy przy wyprzedzaniu roweru (`MAN-13`). Obie reguły mają oznaczenie `quiz-only` i żadna nie ma odpowiednika w `eventRules`.

## Kampania — POZNAŃ

Kampania uwzględnia ukończone szkolenia z Wolnej jazdy. Kolejne misje główne odblokowują się po przejściu poprzednich.

| Etap | Misje | Ćwiczenia |
| --- | --- | --- |
| Szkolenie | `POZ-B-01`–`POZ-B-04` | Strefa zamieszkania i objazd B-1, śluza rowerowa, ustąpienie pieszej na zebrze do wysepki, światła i pierwsza pomoc. |
| Akt 1 | `POZ-A1-01` Pudełko na Rynek · `POZ-A1-02` Trzy znaki na drewnie | Zapięcie kasku, dostawa z objazdem zamkniętego pasażu i trzy zagadki o strefie zamieszkania, zebrze i sygnalizowaniu skrętu. |
| Akt 2 | `POZ-A2-01` Trop przez zebrę · `POZ-A2-02` Plan przed światłami | Zatrzymanie i rzeczywiste ustąpienie pieszej idącej na peron. Dojazd do śluzy pasem i przejazd na zielonym. |
| Akt 3 | `POZ-A3-01` Światła na moście · `POZ-A3-02` Plansza na Ostrów | Kask i lampki o zmroku, bezpieczne podejście po upadku, wezwanie dorosłego i sprawdzenie reakcji oraz przeprowadzenie roweru chodnikiem przy B-9. |

## Kampania — ŁÓDŹ

SzprychaApp uwzględnia szkolenia zaliczone w Wolnej jeździe. Każda z siedmiu głównych misji otwiera kolejny etap.

| Etap | Misje | Ćwiczenia |
| --- | --- | --- |
| Szkolenie | `LOD-B-01`–`LOD-B-04` | Strefa zamieszkania, wymijanie, kontrapas po zmroku i ustąpienie przy wyjeździe z bramy. |
| Akt 1 | `LOD-A1-01` Próbki na Piotrkowską · `LOD-A1-02` Trzy szpulki, jeden trop · `LOD-A1-03` Szkic między rikszami | Przygotowanie roweru, objazd B-1, trzy zagadki drogowe oraz rzeczywiste wymijanie roweru cargo i rikszy. |
| Akt 2 | `LOD-A2-01` Nitka pod prąd · `LOD-A2-02` Klucz spod muralu | Światła i jazda kontrapasem z tabliczką pod B-2, zatrzymanie i ustąpienie przy wyjeździe z bramy. |
| Akt 3 | `LOD-A3-01` Pomoc na podwórku · `LOD-A3-02` Światło w fabryce | Bezpieczne podejście, wezwanie dorosłego i rozmowa z 112 w scence. Dojazd DDR do sygnalizowanego przejazdu rowerowego i dostawa do hali. |

W `LOD-B-02` zdarzenie `cwiczenie_trasy` przy `lod-mijanie-zasady` przypomina o ostrożności przed wymijaniem. Gracz musi zachować bezpieczny odstęp najpierw od roweru cargo, potem od rikszy. Każde wymijanie wymaga osobnego werdyktu `good` dla `MAN-14`.

## Kampania — ZAKOPANE

Po pięciu szkoleniach kampania odblokowuje po dwie misje główne na akt. Postępy w szkoleniach z Wolnej jazdy liczą się również w kampanii. Zjazd zalicza się bez naruszenia MAN-08. Szkolenia i misje główne nie mają limitu czasu ani premii za szybkość.

| Etap | Misje | Ćwiczenia |
| --- | --- | --- |
| Szkolenie | `ZAK-B-01`–`ZAK-B-05` | Kontrola prędkości na spadku, pobocze, wyposażenie i jazda we mgle, B-1, przejazd rowerowy i pierwszy krok przy udzielaniu pomocy. |
| Akt 1 | `ZAK-A1-01` Pudełko pod Giewontem · `ZAK-A1-02` Trzy świerki i jeden trop | Kask, droga wspólna i objazd B-1, zagadki o oznakowaniu i pierwszeństwie. |
| Akt 2 | `ZAK-A2-01` Zielone przy dworcu · `ZAK-A2-02` Kartka spod regli | Przejazd z S-6 i ocena pierwszeństwa, kask i lampki we mgle, dostosowanie prędkości i wcześniejsze hamowanie na zjeździe. |
| Akt 3 | `ZAK-A3-01` Pomoc za mostkiem · `ZAK-A3-02` Plansza za torami | Światła po zmroku, prowadzenie roweru przy B-9, pierwsza pomoc i symulacja rozmowy z 112, prawe pobocze i oczekiwanie na otwarcie zapór. |

## Skróty w Łodzi, Poznaniu, Zakopanem i na Wsi (M24b)

Przed odbiorem przesyłki możesz wybrać objazd albo zsiąść i przeprowadzić rower przez krótsze przejście. Na obu końcach stoi B-1 bez wyjątku dla rowerów. Wjazd rowerem z dowolnej strony daje werdykt `ZNAK-B1`. W tych czterech misjach każdy błąd kończy próbę (`dowolny_blad`), więc za skrót dostaniesz 0 punktów i 0 gwiazdek.

| Misja | Odcinek z B-1 | Trasa na trzy gwiazdki |
| --- | --- | --- |
| [LOD-A3-02](screenshots/294/oficyna.png) | `lod-skrot-oficyna` przy oficynie | Wyjedź z podwórka na północ. Skręć w lewo i wróć drogą dla rowerów po sterownik. Na zielonym przejedź do hali. |
| POZ-A2-02 | `poz-skrot-bulwar` przy bulwarze | Omiń skwer brukowaną alejką od zachodu. Odbierz plan, zajmij śluzę i rusz prosto na zielonym. |
| ZAK-A2-01 | `zak-skrot-dworzec` przy willi | Objedź willę od północy. Drogą dla rowerów dojedź po szkic. Poczekaj na zielone i wolny przejazd. |
| [WIE-A1-01](screenshots/294/lesniczowka.png) | `wie-skrot-lesniczowka` pod lasem | Jedź żwirową drogą po południowej stronie drzew. Odbierz pudełko i jedź prawym poboczem do bramy szkoły. |

Zlecenia dnia i Sezon korzystają z dotychczasowych tras od miejsca odbioru. Dojazd po przesyłkę należy do misji fabularnej.

## Wspólne — Miasteczko Ruchu Drogowego

### Garaż Pana Kazika (#240)

W WAW-T-02 najpierw sprawdzasz rower na rysunku. Zawsze trzeba poprawić kask i hamulec. Pozostałe usterki wynikają z ziarna misji. Po przeglądzie zapinasz kask i włączasz obie lampki do jazdy o zmroku. Dopiero wtedy ruszasz na plac. Reguły ćwiczenia są powiązane z celem w [raporcie pokrycia](coverage.md), a trzy reguły jazdy z `reguly_cwiczone` nadal zapowiada Ola.

W Zleceniach dnia i Sezonie cel `przeglad_garaz` poprzedza trasę. Błędna decyzja albo pominięcie sprawdzenia sprawnego elementu daje `minor` z wyjaśnieniem. Można to poprawić również przy warunku `dowolny_blad`. Pominięcie kontroli opon, łańcucha lub siodełka też wymaga poprawki i pozostaje `minor`. Dopiero próba wyjazdu bez zapiętego kasku, sprawnego hamulca, dzwonka lub prawidłowego tylnego odblasku daje `major` i kończy próbę przy `dowolny_blad`. W pozostałych misjach Kazik zatrzymuje gracza do czasu usunięcia usterki.

Decyzje w Garażu wpływają na mastery. Zegar trasy i rywal ruszają dopiero po przeglądzie. Czas spędzony w Garażu oraz poprawione pomyłki nie obniżają premii czasowej. Weryfikacja katalogu i wyliczenie `par_s` obejmują wyłącznie przejazd.

W **Warsztacie → Przegląd przed jazdą** można powtarzać ćwiczenie z nowym układem usterek. Wskaż numer na rysunku dotykiem, myszą, klawiszem 1–7 lub wybierz go przez Tab i Enter albo krzyżakiem i przyciskiem A. Przeczytaj opis i zdecyduj, czy coś zmienić. Znacznik ✓ potwierdza sprawdzenie. Zegar daje minutę przy tempie 100%, 80 sekund przy 75% i dwie minuty przy 50%. Po tym czasie ćwiczenie trwa dalej bez kary. **Bez limitu** wyłącza zegar od razu.

### Pozostałe ćwiczenia
- **Plac manewrowy:** PLAC-01 ósemka, PLAC-02 slalom, PLAC-03 wąski tor, PLAC-04 zatrzymanie w polu, PLAC-05 ruszanie i sygnalizacja, PLAC-06 jazda z jedną ręką (sygnalizowanie skrętu). Każdy element: brąz/srebro/złoto czasowe, ale tylko przejazd bez dotknięcia linii/pachołka i bez podparcia nogą się liczy.
- **Licencja Szprychy** — egzamin (docs/02 §Finał, docs/04 §6).

## Zasady projektowania misji (dla Codexa i projektantów)
1. Misja trwa 2–5 minut. Checkpoint co ~60 s jazdy.
2. Każda misja ćwiczy 1–3 reguły główne (`reguly_cwiczone`) i ma przynajmniej 1 `zdarzenie_wymuszone`. [Wyjątek dla zagadek na dziedzińcu](#zdarzenia-wymuszone-we-wsi-i-lesie-m21b) opisano przy `WIE-A1-02`.
3. Skrót łamiący przepisy musi istnieć w ~30% misji (pokusa!) i zawsze kosztować więcej niż daje (patrz `docs/04 §2`).
4. Pierwsza misja z nową regułą: Sierżant Ola zapowiada ją w 1 zdaniu *przed* sytuacją. Kolejne razy — bez podpowiedzi.
5. Rywal Turbo łamie przepisy widowiskowo, ale zawsze traci przez to punkty/czas (zatrzymuje go Ola, wjeżdża w korek, musi wrócić). [Przebieg w trzech wyścigach](#konsekwencje-skrótów-turbo-m22).
6. Misje celujące w słabe reguły: generator „Zlecenia Dnia” wybiera szablon misji i podmienia trasę tak, by przechodziła przez obiekty powiązane z regułą o najniższym mastery.
