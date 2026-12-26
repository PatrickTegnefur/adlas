"""Klimatzoner och vegetationszoner till världskartan.

Klimatet kommer från Köppen och Geigers karta (Rubel med flera 2016, ur Python-paketet kgcpy) och växtligheten från
RESOLVE Ecoregions 2017. Båda är mycket mer detaljerade än en skolatlas. Därför slås klasserna ihop till ett fåtal zoner
(tabellerna i underlag.py), gränserna jämnas ut och små fläckar tas bort.
Zonerna går en bit ut i havet, och på skärmen ritas havet ovanpå (js/kartvy.js). Då behöver kusten inte sparas en gång till.
"""
import numpy as np
import shapefile
from PIL import Image, ImageDraw
from rasterio import features
from scipy.ndimage import gaussian_filter
from shapely import coverage_simplify, unary_union
from shapely.affinity import scale
from shapely.geometry import shape

# Områden som en skolatlas brukar räkna till en annan naturtyp än källan gör
EGNA_TYPER = {"Rock and Ice": 15, "Iceland": 11, "Southeast US": 4}
FINHET = 3          # rutor per enhet på kartbladet


def klimatrutor(mapp):
    """Köppens klasser 1 till 31 i ett rutnät av longitud och latitud. 0 är hav."""
    Image.MAX_IMAGE_PIXELS = None
    rutor = np.array(Image.open(mapp / "kmz_int_reshape.png"))
    return np.where(rutor == 32, 0, rutor)


def vegetationsrutor(mapp, klimat, bredd=3600, hojd=1800):
    """Naturtyperna 1 till 14 i ett rutnät av longitud och latitud. 15 är is och berg i dagen, 16 subtropisk skog, 0 är hav."""
    ut = np.zeros((hojd, bredd), np.uint8)
    with shapefile.Reader(str(mapp / "Ecoregions2017.shp"), encoding="latin1") as fil:
        for post in fil.iterShapeRecords():
            namn = post.record["ECO_NAME"]
            typ = next((typ for borjan, typ in EGNA_TYPER.items() if namn.startswith(borjan)), int(post.record["BIOME_NUM"]))
            punkter = np.array(post.shape.points) * [bredd / 360, -hojd / 180] + [bredd / 2, hojd / 2]
            horn, slut = np.floor(punkter.min(0)).astype(int), np.ceil(punkter.max(0)).astype(int) + 1
            bild = Image.new("1", tuple(int(n) for n in slut - horn))
            rita = ImageDraw.Draw(bild)
            ringar = [punkter[a:b] - horn for a, b in zip(post.shape.parts, [*post.shape.parts[1:], len(punkter)])]
            yta = [np.sum(r[:-1, 0] * r[1:, 1] - r[1:, 0] * r[:-1, 1]) for r in ringar]
            for hal in (False, True):                 # hålen sist, de går åt andra hållet
                for ring, a in zip(ringar, yta):
                    if (a < 0) == hal and len(ring) > 2 and abs(a) > 0.2:
                        rita.polygon([tuple(p) for p in ring], fill=not hal)
            mask = np.array(bild)[max(0, -horn[1]):hojd - horn[1], max(0, -horn[0]):bredd - horn[0]]
            y, x = max(0, horn[1]), max(0, horn[0])
            ut[y:y + mask.shape[0], x:x + mask.shape[1]][mask] = typ
    # Källan skiljer inte på tropisk och subtropisk fuktig skog. Norr om Indien och i södra Kina får klimatet avgöra.
    rad, kol = (np.arange(n) * (langd / n) for n, langd in zip(ut.shape, klimat.shape))
    tropiskt = np.isin(klimat[rad.astype(int)[:, None], kol.astype(int)], [1, 2, 3, 4])
    ut[(ut == 1) & ~tropiskt & (np.arange(hojd) < hojd * (90 - 20) / 180)[:, None]] = 16
    return ut


def gor_zoner(blad, rutor, klasser, jamna=2, minst=45):
    """klasser: {zonens kod: [(klasser, sydligaste, nordligaste breddgrad), ...]}. Ger {kod: yta på kartbladet}."""
    b, h = 1000 * FINHET, (blad.hojd + 3) * FINHET          # lite utanför nederkanten, så att kanten inte syns under Antarktis
    # Baklänges från kartbladet till longitud och latitud. På Equal Earth är breddgraderna raka, så en tabell räcker.
    lat = np.linspace(-90, 90, 3601)
    ytterkant = np.array([(*blad.projicera(blad.lon0, p), blad.projicera(blad.lon0 + 90, p)[0]) for p in lat])
    y, x = (np.arange(h) + 0.5) / FINHET, (np.arange(b) + 0.5) / FINHET
    rad_lat = np.interp(y, ytterkant[::-1, 1], lat[::-1])
    mitt, kvarts = np.interp(rad_lat, lat, ytterkant[:, 0]), np.interp(rad_lat, lat, ytterkant[:, 2])
    lon = (x[None, :] - mitt[:, None]) / (kvarts - mitt)[:, None] * 90
    inne = np.abs(lon) <= 180
    lon = (lon + blad.lon0 + 180) % 360 - 180
    rad = np.clip(((90 - rad_lat) / 180 * rutor.shape[0]).astype(int), 0, rutor.shape[0] - 1)
    kol = np.clip(((lon + 180) / 360 * rutor.shape[1]).astype(int), 0, rutor.shape[1] - 1)
    prov = np.where(inne, rutor[rad[:, None], kol], 0)

    # Den zon som dominerar i närheten vinner. Det jämnar ut gränserna och fyller ut till kusten.
    vikt = np.stack([gaussian_filter(sum(np.isin(prov, k) & (rad_lat >= syd)[:, None] & (rad_lat < nord)[:, None]
                                         for k, syd, nord in regler).astype(np.float32), jamna * FINHET, truncate=4)
                     for regler in klasser.values()])
    zon = np.where(vikt.max(0) > 0, vikt.argmax(0) + 1, 0).astype(np.uint8)
    zon = features.sieve(zon, minst * FINHET**2)
    delar = {}
    for g, varde in features.shapes(zon, mask=zon > 0):
        delar.setdefault(int(varde), []).append(scale(shape(g), 1 / FINHET, 1 / FINHET, origin=(0, 0)))
    koder = [k for i, k in enumerate(klasser, 1) if i in delar]
    ytor = coverage_simplify([unary_union(delar[i]) for i, k in enumerate(klasser, 1) if i in delar], 0.8)
    return dict(zip(koder, ytor))
