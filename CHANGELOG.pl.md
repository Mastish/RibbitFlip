# Lista zmian

Tu zapisujemy wszystkie ważne zmiany w RibbitFlipie. English version: [CHANGELOG.md](CHANGELOG.md).

Układ pliku idzie za [Keep a Changelog](https://keepachangelog.com/pl/1.1.0/), a numery wersji za
[Semantic Versioning](https://semver.org/lang/pl/).

## [Unreleased]

### Zmienione
- **GIF ze ściągą, plansza:** wszystkie karty ruszają się naraz, więc pętla trwa kilka sekund, a nie pół minuty. Ściąga w nakładce sama złoży się od nowa po aktualizacji.

## [1.1.0] - 2026-11-30

### Dodane
- **Jak ruszać kapslem:** każdy zestaw ma teraz ściągę. Przed wczytaniem zestawu i w jego opisie w Bibliotece kapsel 3D pokazuje każdy ruch (pochylenie, obrót, potrząśnięcie albo kliknięcie) obok klawisza, który ten ruch naciska.
- **Ściąga jako GIF:** jednym kliknięciem ściąga staje się animowanym GIF-em do posta na Discordzie: **plansza** ze wszystkimi ruchami na jednym obrazku albo **slajdy** z jednym ruchem naraz. Kreator posta robi go sam.
- **Ściąga w nakładce:** okno nakładki może trzymać ściągę na ekranie w trakcie gry. To zwykły obrazek, więc nie spowalnia gry, a po zmianie zestawu odświeża się sam.

### Zmienione
- **Podgląd kapsla:** domyślnie widać teraz kapsel 3D zamiast kuli. Kulę można przywrócić w panelu i w każdym oknie nakładki.
- **Dokumentacja:** README i strona projektu tłumaczą, czym jest kapsel Triki, a README pokazuje panel w krótkim pokazie slajdów.
- **Udostępnianie:** drobne usprawnienia interfejsu kreatora posta.

### Naprawione
- **Drobne poprawki:** nazwy klawiszy w angielskim panelu, czytelniejsze ostrzeżenie z krokami naprawy, gdy sterownik wirtualnego pada przestaje odpowiadać, i kreator posta, który teraz idzie za zmianą języka.

## [1.0.0] - 2026-11-22

Pierwsze publiczne wydanie: wszystko poniżej jest nowe, więc ta lista to cała aplikacja w chwili
publikacji. Co aplikacja robi, opisują README ([Polski](README.md) · [English](README.en.md)) i zakładka ℹ
w każdym module panelu. Od teraz każde wydanie mówi, co zmieniło się od poprzedniego.

### Dodane
- **Połączenie:** RibbitFlip łączy się z kapslem „Triki” przez Bluetooth bez parowania w Windows, czyta jego pochylenie, obrót i przycisk, i obsługuje kilka kapsli naraz, każdy z własnymi ustawieniami i kolorem.
- **Panel:** wszystko ustawiasz w panelu, który otwiera się w przeglądarce, po polsku albo po angielsku; przy pierwszym uruchomieniu pyta, do czego chcesz go używać, i pokazuje tylko te moduły, z przewodnikiem w zakładce „O module” na każdym ekranie.
- **Symulacja:** nie masz jeszcze kapsla? Sterujesz wirtualnym myszą, a reguły reagują tak samo jak na prawdziwy.
- **Mapowanie:** pochylenie, obrót albo kliknięcie kapsla naciska klawisz, klika myszą albo wciska przycisk pada; zaczynasz od sześciu gotowych ruchów albo budujesz reguły typu „gdy kapsel zrobi X, zrób Y”.
- **Koło wyboru:** koło z maksymalnie 16 akcjami na ekranie, wybieranymi ruchem kapsla; akcję wycinka ustawiasz, naciskając klawisz albo skrót.
- **Mysz:** kapsel prowadzi kursor, a klik może zrobić się sam, gdy przytrzymasz kursor w miejscu, z tolerancją na drżenie ręki, którą ustawiasz.
- **Skaner:** cały komputer na jeden sygnał: pasek przesuwa się po ekranie, zatrzymujesz go, drugi go przecina i tam ląduje klik; skaner dopasowuje się do twojego czasu reakcji i ma pulpit do ćwiczeń.
- **Kontroler:** kapsel udaje pad Xbox 360, DualShock 4 albo kontroler Wii.
- **Linia gotowości:** każdy moduł wypisuje, czego jeszcze brakuje, żeby zadziałał (sterowanie, kapsel, moduł, port, sterownik), a przy każdym braku stoi przycisk, który go naprawia.
- **Mniej naraz:** każdy ekran pokazuje to, czego używasz na co dzień; ustawienia na raz zwijają się z aktualnymi wartościami i liczbą zmian, a rzadkie strojenie leży w **Zaawansowane**.
- **Cofnij:** usunięcie reguły, wycinka koła, dźwięku albo pada, wyzerowanie osi 3D i przywrócenie ustawień domyślnych da się cofnąć przez 25 sekund.
- **MIDI i OSC:** ruch kapsla steruje programami muzycznymi i programami do wizualizacji i świateł na scenie, takimi jak TouchDesigner, Resolume i VRChat.
- **Usługi:** ruch kapsla wysyła polecenia do Discorda, Home Assistanta, OBS Studio i innych; przy dwóch otwartych oknach panelu wysyła tylko jedno.
- **Synth:** kapsel gra w przeglądarce jak instrument, z biblioteką brzmień, własnymi nagranymi próbkami i tłami, które reagują na dźwięk; od „wyłączone” do pierwszego dźwięku dzieli jedno kliknięcie.
- **Zestawy:** wczytujesz gotowy zestaw, udostępniasz własny jako plik albo post na Discordzie, a zestaw może wczytać się sam, gdy przełączysz się na wskazaną grę; pole gry mówi, czy to jest włączone.
- **Zestawy › Nadpisywanie:** nadpisanie zestawu zachowuje jego grę, opis i instrukcję, a zestaw zapisany bez Syntha nigdy nie czyści padów osoby, która go wczytuje.
- **Zestawy › Kasety:** każdy zestaw to filcowa kaseta; jedną z ośmiu wybierasz przyciskiem kasety obok **Zapisz zestaw** albo w podglądzie zestawu, który pokazuje też opis autora i to, co zestaw robi, reguła po regule; plik niesie kasetę do wszystkich.
- **Zestawy › Gry:** zestaw, który wczytuje się z grą, trafia na kapsel wybrany w panelu, najpierw zapisuje kopię i proponuje Cofnij.
- **Zestawy › Gotowe pod gry:** przykładowe zestawy do Exo One, Egging On, UFO 50, Balatro, Big Walk, Outer Wilds (z kołem narzędzi) i Portal 2, z przyciskami odczytanymi z plików samych gier.
- **Kilka kapsli:** Cofnij import wraca na kapsel, który import zmienił, a przełącznik Mapowania pokazuje wybrany kapsel.
- **Nakładka:** małe okna nad grą pokazują ściągę twoich ustawień, koło wyboru, podgląd kapsla i twoją własną klawiszologię zapisaną jako notatka gracza.
- **Podgląd kapsla:** podgląd orientacji pokazuje kulę albo model 3D kapsla, wybierany w panelu i osobno w każdym oknie nakładki.
- **Wygląd kapsla:** dziewięć filcowych nakładek wybieranych w edytorze kapsla z wolno obracającym się podglądem 3D; pigułka i model 3D zawsze pokazują tę samą.
- **Czułość:** wygładzanie, punkt zerowy, martwa strefa, zakres i krzywa, a kapsel odłożony na stół przestaje sterować, dopóki znowu nie drgnie.
- **Ustawienia › Moduły wyłączone na starcie:** moduły, których nie używasz, zostają wyłączone, bez zakładki, bez pracy w tle i bez otwartych portów; to samo robi skrót z `--disable` albo `--only`.
- **Awaryjne zatrzymanie:** `Alt`+`R`+`F` wyłącza wszystko naraz, także trwające makra i ruch kontrolera, i puszcza trzymane klawisze; działa też z menu ikony w zasobniku, a każdy moduł wraca własnym przełącznikiem.
- **Serwer MCP:** asystent AI, taki jak Claude Code, może czytać i składać twoje zestawy, a każda jego zmiana zostawia notkę w panelu; nigdy nie nadpisuje zapisanego zestawu.
- **Bezpieczne ustawienia:** pliki ustawień zapisują się w jednym kroku, a uszkodzony plik zostaje odłożony jako kopia, zamiast zastąpić go domyślnymi; panel ostrzega, gdy do folderu nie da się pisać.
- **Prywatność:** wszystko działa na twoim komputerze; serwer słucha tylko na `127.0.0.1`, bez chmury, kont i telemetrii.
- **RibbitBeat (wersja wczesna):** gra rytmiczna dołączona do projektu: pochylasz kapsel, żeby trafić wysokość każdej nuty, i trzymasz przycisk, żeby twoja żaba śpiewała.
- **RibbitBeat › Gracze:** do ośmiu graczy naraz na kapslach, padach, myszy albo klawiaturze, na osobnych torach albo w chórze, do tego żabie boty na czterech poziomach.
- **RibbitBeat › Menu:** kapsel i pad sterują menu wskaźnikiem w kształcie żabiej łapki w kolorze gracza, celowanym pochyleniem kapsla albo lewą gałką.
- **RibbitBeat › Utwory:** 19 wbudowanych melodii z domeny publicznej, twoje własne pliki MIDI i trzy paczki muzyki klasycznej na otwartych licencjach z IMSLP, pobierane jednym kliknięciem.
- **RibbitBeat › Wybór utworu:** utwory stoją na kole, które przeskakuje po jednym, z sortowaniem **Od najłatwiejszych**, zakresem trudności każdej partii i twoimi plikami .mid, pobraniami i paczkami w zakładce **Wgraj własny**.
- **RibbitBeat › Silnik MIDI:** podkład gra jako **Jeden instrument**, **Jak w pliku** albo zestaw **Zespół**, **Orkiestra**, **Orkiestra dęta**, **Konsola 8-bit**, **Pozytywka** lub **Syntezatory**, z perkusją z pliku.
- **RibbitBeat › W trakcie utworu:** ramka każdego gracza pokazuje mnożnik, pięć miejsc na gwiazdki i, przy dwóch graczach lub więcej, miejsce i stratę do lidera.
- **RibbitBeat › Nagrody:** ekipa zdobywa sławę i kręci kołem po instrumenty, skórki żab i sceny; pełny komplet otwiera Studio instrumentów, w którym budujesz albo nagrywasz własny instrument.
- **RibbitBeat › Konta:** lokalne konta, profile i tabela wyników pamiętają, kto grał i kto trafiał nuty najczyściej; nic nie wychodzi poza komputer.
- **RibbitBeat › Stworzona z AI:** kod i grafiki gry powstały z pomocą AI pod kierunkiem autora, co menu mówi pod etykietą **Stworzona z AI**.
- **Pliki do pobrania:** trzy pliki: `RibbitFlip.exe` ze wszystkim, `RibbitFlip-Essential.exe` bez Syntha i gry oraz `RibbitBeat.exe`, sama gra na pełnym ekranie.
- **Dokumentacja:** README i strona projektu po polsku i po angielsku, przewodnik na start, przewodnik po kapslu jako pomocnej dłoni, strony dla programistów i instrukcja usunięcia aplikacji.
