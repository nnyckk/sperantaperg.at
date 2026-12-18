# Formate poze pentru știri

Fiecare știre are folderul ei, după numărul articolului: `id01/`, `id02/`, … `id05/`.

## Cele 3 variante

| Fișier | Dimensiune | Unde apare | Obligatoriu? |
|---|---|---|---|
| `cover01` | **2560×1440** (16:9) | Banner-ul de sus din articol | **Da** |
| `card01` | **1200×630** | Cardurile de pe /noutati, prima pagină, „Vezi și alte articole” și preview-ul pe WhatsApp/Facebook | Nu. Dacă lipsește, se folosește `cover01`, tăiat pe mijloc. |
| `img01`, `img02`, … | **1920×1080** (16:9)<br>sau 1080×1920 dacă e verticală | Galeria din articol | Nu. Doar dacă articolul are galerie. |

**Format fișier:** JPG (calitate 85–90%) sau WebP.

## Sfaturi

**`cover01`, banner-ul**
- Pune o imagine de atmosferă, **fără text**. Titlul articolului apare peste ea.
- Ce contează trebuie să fie **în mijlocul pozei**. Pe calculator se taie sus și jos, iar pe telefon stânga și dreapta.

```
┌──────────────────────────────────┐
│                                  │  ← se taie pe calculator
│      ┌────────────────────┐      │
│      │    ZONĂ SIGURĂ     │      │  ← oamenii și tot
│      │ (mijlocul pozei)   │      │    ce contează
│      └────────────────────┘      │
│                                  │  ← se taie pe calculator
└──────────────────────────────────┘
   ↑ se taie pe telefon     se taie pe telefon ↑
```

**`card01`, thumbnail-ul de anunț**
- **Poate avea text**, de exemplu afișul evenimentului. Apare aproape întreg.
- Lasă o margine de circa 5% fără nimic important la marginea pozei.

**Galeria**
- Pozele verticale apar tăiate în previzualizarea galeriei, dar la click se văd întregi.

## Ce face site-ul singur

- Micșorează automat fiecare poză la mărimea potrivită pentru fiecare loc și ecran, în format WebP. Originalele rămân neatinse.
- Face singur miniaturile de sub galerie. **Folderele `thumbs/` nu mai sunt necesare.**
- Dacă înlocuiești o poză (cu același nume), variantele se refac singure. Vizitatorii o văd pe cea nouă cel târziu a doua zi.

**Opțional, după ce urci pozele unei știri noi:** deschide o dată în browser
`https://sperantaperg.at/noutati/img.php?prepara=6` (cu numărul știrii).
Pregătește toate variantele dinainte, ca primul vizitator să nu aștepte. Pentru toate știrile odată: `?prepara=toate`.

## Exemplu de folder

```
id06/
├── cover01.jpg     2560×1440   banner
├── card01.jpg      1200×630    card + WhatsApp/Facebook
├── img01.jpg       1920×1080   galerie
├── img02.jpg       1920×1080   galerie
└── img03.jpg       1080×1920   galerie (verticală)
```
