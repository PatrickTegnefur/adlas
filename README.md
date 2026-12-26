# ADlas

Kartövningar i geografi, digitalt och på papper. Eleven väljer bland färdiga övningar, och läraren kan göra egna och dela dem som länk eller skriva ut dem med facit.

Sidan finns på https://patricktegnefur.github.io/adlas/

| Fil eller mapp | Innehåll |
|---|---|
| `index.html` | Hela sidan: startvyn, lärarens sida och elevens övning |
| `js/startvy.js` | Startvyn. Bildkorten står i listan `KORT` och raden Öva direkt i `DIREKT` |
| `js/karta.js` | Länken, lärarens sida och utskriften |
| `js/papper.js` | Passar in varje utskrivet blad på ett A4 med så stor karta som möjligt |
| `js/elev.js` | Lägena Lär, Flerval, Klicka, Svår och Skriv |
| `css/spel.css` | Spelläget: hur en övning fyller fönstret i mobil och dator |
| `css/knappar.css` | Svarsknapparna i Flerval, och vägskyltarna för städer |
| `js/medlem.js` | Övningen om EU, Nato och Norden |
| `js/minne.js` | Repetition och personbästa |
| `js/platser.js` | Allt som går att öva på. Medlemsländerna står i `MEDLEMSKAP` |
| `js/kartvy.js` | Ritar kartan och sköter klick och zoom |
| `kartprojektioner/` | Egen övning: jämför Mercator och Equal Earth |
| `kartor/`, `flaggor/`, `js/startbilder.js` | Färdiga kartor, flaggor och bilder |
| `bygg/` | Python som gör kartorna och bilderna. Behövs bara om de ska ändras |

Inget behöver byggas eller installeras. Utseendet kommer från PT Design 2.0 (`https://patricktegnefur.github.io/brand/`).

## Länkarna

Hela övningen ligger i länken efter `#`, så inget skickas till någon server.

- `#uppgift=lander&karta=af` öppnar en färdig övning
- `#uppgift=flaggor&karta=va&start=flerval&pass=kort&urval=alla` börjar med tio slumpade frågor bland alla flaggor
- `#uppgift=lander&start=klicka&urval=SENODK&titel=Norden` är en övning som en lärare har gjort
- `#skapa=lander` öppnar lärarens sida
- Utan något efter `#` visas startvyn

Den som kan läsa länken kan se vilka platser som ingår, så sidan passar övning bättre än prov.

## Kartorna

- Vilka länder, städer, hav, floder, berg och öar som är med, och vad de heter, står i `bygg/underlag.py`. Kör sedan `bygg/skapa-karta.py`, och `bygg/skapa-startbilder.py` om bilderna på startvyn ska följa med.
- Kartdata kommer från Natural Earth (fri att använda). Flaggorna kommer från github.com/hjnilsson/country-flags (fria att använda).
- Jordplattorna kommer från Peter Bird (2003) via github.com/fraxen/tectonicplates (licens ODC-BY, källan ska anges).
- Klimatzonerna är förenklade efter Köppen och Geigers karta, Rubel med flera (2016), ur Python-paketet kgcpy (BSD). Växtligheten är förenklad efter RESOLVE Ecoregions 2017 (licens CC BY 4.0, källan ska anges). Namn, färger och vad som räknas till varje zon står i `KLIMATZONER` och `VAXTZONER` i `bygg/underlag.py`.
- Sveriges landskap kommer från github.com/perliedman/svenska-landskap (CC0, bygger på Lantmäteriets data).
- Åarna i södra Sverige är förenklade linjer som följer orterna längs ån. De står i `EGNA_FLODER` i `underlag.py`.
- Krim ritas som en del av Ukraina och Golanhöjderna som en del av Syrien, till skillnad från i originaldatan.

## När du ändrar en fil

Webbläsare sparar gamla versioner en stund. Därför slutar länkarna i HTML-filerna på `?v=11`.
Höj siffran på alla ställen i båda HTML-filerna när du har ändrat en `.js`- eller `.css`-fil.

## Uppgifter stannar i webbläsaren

Elevens repetition, personbästa och senaste övning sparas bara i webbläsaren (localStorage), utan namn. Inget skickas till någon server.
Varje sida har en spärr (Content-Security-Policy) som stoppar försök att skicka uppgifter. Nya sidor ska ha samma rad.

## Villkor

© Patrick Tegnefur. Använd gärna verktygen i din undervisning och låt dig inspireras, men kopiera eller publicera inte koden och innehållet vidare utan samtycke. Hela texten finns i [LICENSE.md](LICENSE.md).
