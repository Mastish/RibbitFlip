<p align="center">
  <img src="docs/assets/mascot.png" alt="RibbitFlip" width="300">
</p>

<p align="center">
  <a href="https://mastish.github.io/RibbitFlip/"><img src="docs/assets/buttons/strona.png" alt="Strona projektu" height="46"></a>
  <a href="https://discord.gg/tyv2MjjVdb"><img src="docs/assets/buttons/discord.png" alt="Discord" height="46"></a>
  <a href="../../releases"><img src="docs/assets/buttons/pobierz.png" alt="Pobierz .exe" height="46"></a>
</p>

<p align="center">
  <a href="README.md"><img src="docs/assets/buttons/polski-aktywny.png" alt="Polski" height="37"></a>
  <a href="README.en.md"><img src="docs/assets/buttons/english.png" alt="English" height="37"></a>
</p>

<h1 align="center">RibbitFlip</h1>

<p align="center">
  <b>Zamień ruch kapsla „Triki” w co tylko wymyślisz.</b><br>
  RibbitFlip to darmowa aplikacja na Windows, która robi z kapsla „Triki” kontroler ruchu do całego komputera.<br>
  Przechylasz, obracasz albo klikasz kapsel, a RibbitFlip reaguje tak, jak ustawisz: naciska klawisz, rusza myszą,<br>
  wciska przycisk pada, gra nutę albo wysyła polecenie do innego programu. Wszystko dzieje się na Twoim komputerze, bez chmury i bez kont.
</p>

<p align="center">
  Windows · za darmo · otwarty kod (MIT) · potrzebny kapsel „Triki” z Żabki.<br>
  Powstał także z myślą o osobach z niepełnosprawnością ruchową: <a href="#dostępność-komputer-jednym-sygnałem">komputer obsłużysz jednym sygnałem</a>.
</p>

<p align="center">
  <a href="../../releases/latest"><img src="https://img.shields.io/github/v/release/Mastish/RibbitFlip?label=Aktualna%20wersja&color=e4007c" alt="Aktualna wersja"></a>
  <img src="https://img.shields.io/badge/Licencja-MIT-yellow.svg" alt="Licencja: MIT">
  <img src="https://img.shields.io/badge/System-Windows-0078D6.svg" alt="System: Windows">
  <img src="https://img.shields.io/badge/bez-chmury%20·%20bez%20telemetrii-2f9e57.svg" alt="Bez chmury, bez telemetrii">
</p>

## Czym jest kapsel „Triki”

„Triki” to mały kapsel z czujnikiem ruchu i przyciskiem, który łączy się przez Bluetooth. Sprzedaje go
Żabka, polska sieć sklepów, a kosztuje kilkadziesiąt złotych. Oficjalnie działa tylko z grami w Strefie
Gier aplikacji Żappka. RibbitFlip pozwala używać go także poza nią: w grach na PC, w programach
muzycznych i do obsługi komputera bez myszy i klawiatury.

Główna część projektu to aplikacja RibbitFlip. Dołączona do niej gra
[RibbitBeat](#w-zestawie-gra-ribbitbeat) jest dodatkiem we wczesnej wersji.

> [!NOTE]
> **Nieoficjalny projekt hobbystyczny, niezwiązany z Żabką.** RibbitFlip działa z kapslem „Triki”,
> ale Żabka go nie tworzy, nie wspiera ani nie sponsoruje. Pełne zastrzeżenie jest
> [na końcu tego pliku](#zastrzeżenie).

<p align="center"><img src="docs/assets/readme/panel-pl.webp" alt="Zrzuty z prawdziwej aplikacji RibbitFlip, zmieniające się co kilka sekund: Kontroler z wirtualnym padem Xbox i wykresem warunku na żywo, Koło wyboru, Mysz, Skaner z pulpitem testowym, Synth z padem grającym i Połączenie z kapslem." width="880"><br>
<sub>Prawdziwy panel RibbitFlipa: Kontroler, Koło wyboru, Mysz, Skaner, Synth i Połączenie.</sub></p>

<p align="center"><a href="https://mastish.github.io/RibbitFlip/#jak"><img src="docs/assets/readme/karta-pl.gif" alt="Karta RibbitFlip: zobacz, co potrafi kapsel. Karuzela krótkich filmów o modułach aplikacji, między innymi emulacja kontrolera, mysz, mapowanie klawiszy, skaner ekranu i asystent AI. Kliknij, żeby obejrzeć wszystkie 14 na stronie projektu." width="880"></a><br>
<sub><a href="https://mastish.github.io/RibbitFlip/#jak">▶ Kliknij kartę i zobacz 14 krótkich filmów na stronie projektu.</a></sub></p>

## Szybki start

W [Releases](../../releases) są trzy pliki:

- `RibbitFlip.exe`: cała aplikacja; jeśli nie wiesz, który wybrać, to ten.
- `RibbitFlip-Essential.exe`: ta sama aplikacja bez Syntha i gry, gdy kapsel ma tylko sterować komputerem.
- `RibbitBeat.exe`: sama gra rytmiczna RibbitBeat (dodatek we wczesnej wersji), od razu na pełnym ekranie, do grania z przyjaciółmi.
  Kapsle dołączają do gry, gdy na tym samym komputerze działa RibbitFlip albo RibbitFlip Essential.

1. Pobierz `RibbitFlip.exe` z [Releases](../../releases) i włóż go do osobnego folderu.
2. Uruchom go. Panel otworzy się sam w przeglądarce.
3. Naciśnij środek kapsla i trzymaj go blisko komputera. Parowanie w Windows nie jest potrzebne.
4. W zakładce **Zestawy** wczytaj gotowy zestaw i włącz jego moduł przełącznikiem **Wył./Wł.**

Bez kapsla przełącz panel na **Symulację** i prowadź kapsel myszą. Pełna instrukcja,
okno SmartScreen i rozwiązywanie problemów: **[Pierwsze kroki](docs/pl/pierwsze-kroki.md)**.

## Jak to działa

<p align="center"><img src="docs/assets/jak-to-dziala-pl.png" alt="Kapsel Triki wysyła ruch przez Bluetooth do RibbitFlipa na Twoim komputerze. RibbitFlip zamienia go w klawiaturę i mysz, koło wyboru, skaner ekranu, gamepad, MIDI, OSC, usługi sieciowe, syntezator albo grę RibbitBeat, w której od razu wypróbujesz kapsel. Alt+R+F zatrzymuje wszystko naraz." width="820"></p>

Kapsel przez cały czas mówi komputerowi, jak jest przechylony, czy się obraca i czy ktoś nacisnął
przycisk. Ty ustalasz reguły w rodzaju **„gdy kapsel zrobi X, zrób Y”**, na przykład: gdy przechylę
kapsel w prawo, przełącz na następny utwór. Wszystko ustawiasz w **panelu**, który otwiera się
w przeglądarce. Stop awaryjny `Alt`+`R`+`F` wyłącza wszystko naraz.

| Moduł | Co robi |
|---|---|
| **Mapowanie** | Przechylenie, obrót albo kliknięcie kapsla naciska klawisz, klika myszą albo wciska przycisk pada. |
| **Koło wyboru** | Koło z maksymalnie 16 akcjami na ekranie, wybierasz jedną ruchem kapsla. |
| **Mysz** | Kapsel prowadzi kursor, a kliknięcie może zrobić się samo, gdy zatrzymasz kursor. |
| **Skaner** | Cały komputer jednym sygnałem: pasek jedzie przez ekran, a Ty zatrzymujesz go tam, gdzie ma kliknąć. |
| **Kontroler** | Kapsel udaje pad: Xbox 360, DualShock 4 albo Wii. |
| **MIDI** | Ruch kapsla steruje programem muzycznym: głośnością, filtrem albo nutami. |
| **OSC** | Ruch kapsla trafia do programów od wizualizacji, świateł i sceny (TouchDesigner, Resolume, VRChat). |
| **Usługi** | Ruch kapsla wysyła polecenie do Discorda, Home Assistanta, OBS Studio i innych. |
| **Synth** | Kapsel gra w przeglądarce jak instrument. |
| **RibbitBeat** | Gra rytmiczna: śpiewasz nuty piosenki, przechylając kapsel, sam albo ze znajomymi. |

O kilku kapslach naraz, gotowych zestawach do wymiany, nakładkach nad grą i asystencie AI (MCP)
przeczytasz w **[pełnym opisie funkcji](docs/pl/funkcje.md)**.

Na słabszym komputerze moduły, których nie używasz, wyłączysz przy starcie w **Ustawienia → Moduły
wyłączone przy starcie** albo parametrem, na przykład `RibbitFlip.exe --disable kolo,nakladka,synth,gra`.
Szczegóły: **[Słabszy komputer](docs/pl/funkcje.md#słabszy-komputer-uruchom-tylko-potrzebne-moduły)**.

## Dostępność: komputer jednym sygnałem

RibbitFlip powstał także z myślą o osobach, które nie mogą korzystać ze standardowej myszy
i klawiatury. **Skaner ekranu** zamienia jeden pewny ruch, na przykład skinienie głową albo
naciśnięcie przycisku, w obsługę całego komputera. **Klik bez klikania** klika sam, gdy
zatrzymasz kursor, a kapsel można przypiąć do czapki. To ta sama technika co Switch Control
w Apple i Switch Access w Androidzie. Kapsel kosztuje kilkadziesiąt złotych, więc to tani test,
zanim ktoś kupi sprzęt specjalistyczny. RibbitFlip jest projektem hobbystycznym, a nie wyrobem medycznym.
Więcej: **[RibbitFlip jako pomocna dłoń](docs/pl/pomocna-dlon.md)**.

## W zestawie: gra RibbitBeat

<p align="center"><a href="https://mastish.github.io/RibbitFlip/#zagraj"><img src="docs/assets/plakaty/pl-1-gra.jpg" alt="Zobacz wszystkie plakaty RibbitBeat w ruchu na stronie projektu" width="820"></a><br>
<sub><a href="https://mastish.github.io/RibbitFlip/#zagraj">▶ Plakaty RibbitBeat w ruchu: karuzela na stronie projektu</a></sub></p>

**RibbitBeat** to gra rytmiczna dołączona do RibbitFlipa jako dodatek. Najszybciej pokazuje, jak
działa kapsel: przechylasz go, żeby trafić w wysokość nuty, i trzymasz przycisk, gdy Twoja żaba ma
śpiewać. Do ośmiu graczy naraz, a bez kapsla zagrasz myszą, klawiaturą albo padem. Gra jest
we wczesnej wersji, więc wygląd i punktacja mogą się jeszcze zmienić. Powstała z pomocą AI:
kod i grafiki pod kierunkiem autora projektu. W panelu otwiera ją przycisk **RibbitBeat** w grupie
**Wypróbuj**. Pełny opis:
**[RibbitBeat: gra dołączona do projektu](docs/pl/ribbitbeat.md)**.

## Dokumentacja

| Chcesz… | Przeczytaj |
|---|---|
| zainstalować i uruchomić aplikację, rozwiązać problem | [Pierwsze kroki](docs/pl/pierwsze-kroki.md) |
| poznać wszystkie moduły i ustawienia | [Co potrafi RibbitFlip](docs/pl/funkcje.md) |
| poznać grę RibbitBeat: zasady, sterowanie, utwory, nagrody | [RibbitBeat: gra dołączona do projektu](docs/pl/ribbitbeat.md) |
| sterować komputerem bez myszy i klawiatury albo jednym sygnałem | [Pomocna dłoń](docs/pl/pomocna-dlon.md) |
| wiedzieć, co aplikacja wysyła i jak jest zabezpieczona | [Bezpieczeństwo i prywatność](docs/pl/prywatnosc.md) |
| uruchomić ze źródeł, zbudować `.exe`, poznać budowę | [Dla programistów](docs/pl/programisci.md) |
| podłączyć asystenta AI | [MCP](docs/MCP.md) |
| sprawdzić, co się zmieniło | [Lista zmian](CHANGELOG.pl.md) |
| pomóc w rozwoju albo zgłosić lukę | [CONTRIBUTING](.github/CONTRIBUTING.md) · [SECURITY](.github/SECURITY.md) |

Każdy moduł ma też w panelu zakładkę **Informacje** z poradnikiem i rysunkami.

## Dla programistów

Ze źródeł (Windows, Python 3.10 lub nowszy):

```bash
pip install -r requirements.txt
python ribbitflip_monitor.py --simulate     # bez sprzętu: ruch udawany, wyjścia prawdziwe
python ribbitflip_monitor.py                # prawdziwy kapsel, pełne sterowanie
```

Panel otwiera się pod `http://127.0.0.1:8770/`. Flagi wiersza poleceń, budowa `.exe` i opis
wnętrza: **[Dla programistów](docs/pl/programisci.md)**.

```text
ribbitflip_monitor.py   aplikacja: połączenie z kapslem, reguły, wyjścia, lokalny serwer panelu
web/                    panel w przeglądarce (HTML, JS, CSS)
docs/                   dokumentacja, strona projektu, grafiki
Presets/                zestawy dołączone do programu
examples/               przykładowe pliki konfiguracji
tests/                  testy
tools/                  narzędzia pomocnicze, wydania, przegląd przed publikacją
build_exe.bat           buduje dist/RibbitFlip.exe i dist/RibbitBeat.exe jednym dwuklikiem (PyInstaller); full, essential, beat, all: pojedynczo albo wszystkie
RibbitFlip.spec         przepis PyInstallera: co trafia do jednoplikowego .exe (pełny i Essential)
RibbitBeat.spec         przepis samej gry; jej punkt wejścia to ribbitbeat_app.py
```

## Społeczność

Zestawy, pomoc, pomysły i nagrania znajdziesz na **[serwerze Discord](https://discord.gg/tyv2MjjVdb)**,
na forach #zestawy, #pomoc, #pochwal-się i #pomysły. Przycisk **„Zgłoś problem”** w stopce panelu
przygotuje zgłoszenie, ale niczego nie wysyła sam. Błędy, które się powtarzają, zgłaszaj w
[GitHub Issues](../../issues).

<p align="center"><img src="docs/assets/readme/sciaga-big-walk-pl.gif" alt="Animowana ściąga ruchu zestawu Big Walk na dwa kapsle, zrobiona przez RibbitFlipa: przy każdej regule kapsel 3D pokazuje ruch (pochylenie, obrót, potrząśnięcie, przycisk), obok krótkie zdanie, co zrobić, i klawisz albo przycisk myszy, który ten ruch naciska." width="880"><br>
<sub>Tak wygląda ściąga ruchu, którą RibbitFlip robi sam. Kreator posta z karty „Wymiana z innymi” dokłada ją do zestawu,
a w Bibliotece zrobisz ją przyciskiem „GIF: plansza” albo „GIF: slajdy”. Kto pobierze zestaw, od razu widzi, jak ruszać kapslem.</sub></p>

Apka jest darmowa i taka zostanie. Jeśli Ci się przydaje, możesz
[postawić mi kawę na Ko-fi](https://ko-fi.com/mastish) albo polecić ją znajomym.

## Licencja

MIT, © 2026 Mastish. Jeśli używasz projektu albo go forkujesz, zachowaj notkę o prawach
autorskich i autorstwie. Zależności i ich licencje: [`third_party_licenses/`](third_party_licenses/README.md).
Odtworzenie protokołu przez społeczność i podziękowania: [`CREDITS.md`](docs/CREDITS.md).

## Zastrzeżenie

- **Nieoficjalny projekt hobbystyczny.** RibbitFlip działa z kapslem „Triki” z Żabki, ale Żabka
  go nie tworzy, nie wspiera ani nie sponsoruje.
- **Nazwy wyłącznie opisowo.** „Triki” i wszystkie inne nazwy produktów, firm, gier, programów
  i usług należą do swoich właścicieli. Padają tylko po to, żeby pokazać, z czym RibbitFlip
  współpracuje, i nie oznaczają żadnego powiązania ani wsparcia.
- **Bez gwarancji.** Aplikacja jest udostępniana „tak jak jest”, do użytku hobbystycznego
  i edukacyjnego (patrz [`LICENSE`](LICENSE)). To nie jest wyrób medyczny.
