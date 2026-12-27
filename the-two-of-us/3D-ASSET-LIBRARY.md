# The Two of Us — 3D Asset Library & District Art Direction

This is the approved sourcing shortlist for the shared world. Prefer CC0 assets for static environments and props; use MIT assets for animated characters. Keep every original license/attribution file alongside downloaded assets. Do not import an entire pack blindly: select only assets needed by a scene, optimize textures, and record exact source and license per file.

## Character system

| Use | Asset | Format / licence | Notes |
|---|---|---|---|
| Player male | CodeLove Male Adult 01 | GLB, MIT | 7,440 tris, 80-bone rig, 909 KB, 10 compatible clips. https://models.codelove.in/models/male-adult-01/ |
| Player female | CodeLove Female Adult 01 | GLB, MIT | 8,732 tris, 80-bone rig, 1,004 KB, 10 compatible clips. https://models.codelove.in/models/female-adult-01/ |
| Expanded avatar options | CodeLove Rigged Adults collection | GLB, MIT | 40 model collection, 34 MB total. Select matching style/scale models only. https://models.codelove.in/models/collection/rigged-adults/ |
| Stylized alternative | Quaternius Universal Base Characters | glTF, CC0 | Six male/female base models, humanoid rig, 20 hairstyles, average 13k triangles. Standard free tier is a subset. https://quaternius.com/packs/universalbasecharacters.html |
| Outfit expansion | Quaternius Modular Character Outfits — Fantasy | glTF, CC0 | 12 outfits / 62 parts, rigged, compatible with Universal Base Characters. https://quaternius.com/packs/modularcharacteroutfitsfantasy.html |

**Important:** The character concept-art image previously shown was not a render of these models. The in-game style is currently a low-poly/stylized asset direction, not realistic AAA character art. The character preview and district avatar now reference the same CodeLove model pair; validate actual rendering and animation clips before release.

## Shared world foundation

| Environment need | Recommended pack | Use |
|---|---|---|
| Island foliage and gardens | Quaternius Stylized Nature MegaKit — CC0 | Trees, plants, flowers, rocks, grass and bushes. https://quaternius.com/packs/stylizednaturemegakit.html |
| Urban architecture | Quaternius Downtown City MegaKit — CC0 | Modular streets, façades, sidewalks, buildings and city dressing. https://quaternius.com/packs/downtowncitymegakit.html |
| Interior and home furnishing | Quaternius Ultimate House Interior Pack | Home Builder room dressing; verify the individual pack page's current licence before download. |
| Additional furniture | Quaternius Furniture Pack / Ultimate Furniture Pack | Sofas, beds, tables, lights and shelves; verify pack-level licence. https://quaternius.com/ |
| Modern buildings | Quaternius Buildings Pack — CC0 | Simple building silhouettes for distant skyline and district backdrops. https://quaternius.com/packs/buildings.html |

## Integrated city landmark assets

The following CC0 PBR GLBs are now bundled under `public/models/city-pbr/` and used by the City Explorer hub as streamed landmark models: hotel, restaurant, office tower, public library, hospital, shopping mall, luxury home and park, plus PBR street lamps, benches, bus stops, golden-ipe trees and parked cars. These are the detailed/PBR variants from Kayque Rotondo and Cláudia Dias Roxinol's Low-Poly City Kit. They include procedural PBR textures and more geometric detail than the base pack. Provenance and the CC0 1.0 licence are preserved in `public/models/city-pbr/ASSET-CREDITS.md` and `CC0-LICENSE.txt`.

This is a meaningful move from generated box-only landmarks toward authored GLB assets, but the current pack is still stylised and should not be described as photorealistic AAA. The next asset pass should source higher-fidelity licensed modular façades, vehicles, vegetation, street furniture and character outfits, with LODs and texture compression before expanding the streamed world.

## District-by-district asset plan

### Love Island
- Stylized Nature MegaKit (CC0): trees, shrubs, flowers, rocks, grass and garden paths.
- Animated animal pack (Quaternius): optional birds/butterflies/ambient wildlife; verify individual pack licence and format.
- Add authored shoreline, water, sunset lighting, benches, gazebo and stargazing deck.

### Bollywood Boulevard
- Downtown City MegaKit (CC0): street façades, city blocks and venue exteriors.
- Sushi Restaurant Kit / restaurant props from Quaternius: reuse only neutral food-stall and interior props; check pack licence.
- Build a custom theatre marquee, red-carpet plaza, film-set stage and dance floor.

### Hero Academy
- Quaternius Modular Sci-Fi MegaKit: futuristic training campus, corridors, doors and control-room pieces; verify exact pack licence.
- Sci-Fi Essentials Kit: hologram/robot/tech dressing; verify exact pack licence.
- Use original, non-infringing superhero-inspired iconography; do not copy Marvel character models/logos.

### Knowledge Quarter
- Downtown City MegaKit (CC0): museum/library exterior and plaza.
- Medieval Village MegaKit (CC0): historical architecture for a civilisation gallery.
- Add custom library shelves, interactive atlas, science exhibits and observatory props.

### Cinema City
- Downtown City MegaKit (CC0): cinema district street, storefronts and urban blocks.
- Cyberpunk Game Kit: neon lighting and arcade/cinema dressing; verify pack-level licence.
- Build a custom film museum, screening hall, soundstage and outdoor premiere plaza.

### Velvet Lounge
- Ultimate House Interior Pack / Furniture Pack: lounge seating, bedroom/living-room props and lighting; verify individual licence.
- Downtown City MegaKit (CC0): rooftop skyline context.
- Create a private lounge with warm lighting and tasteful, non-explicit décor.

### Mystery District
- Medieval Village MegaKit (CC0): old-town street, houses, doors, stairs and interiors.
- Modular Dungeon Pack / Sci-Fi Essentials Kit: archive, observatory, secret-room and puzzle machinery; verify pack-level licence.
- Keep the railway station GLBs already in public/models for Midnight Files.

### Arcade Central
- 3D Card Kit — Fantasy: card tables, tokens and collectible props; verify pack-level licence.
- Cyberpunk Game Kit: neon arcade shell, cabinets and lighting; verify pack-level licence.
- Platformer Game Kit: stylized props and obstacle-course elements; verify pack-level licence.

### Our Dream Home
- Ultimate House Interior Pack + Furniture Pack: kitchen, living room, bedroom, bathroom and décor.
- Buildings Pack (CC0): exterior apartment/building shells.
- Build a modular Indian apartment layout with editable materials, furniture snapping and saved room state.

### Couple Lab
- Universal Base Characters / CodeLove Rigged Adults: character previews and quiz hosts.
- 3D Card Kit: question cards, collectible badges and round props.
- Furniture Pack: cosy quiz-room setting; verify pack-level licence.

## Licensing and engineering rules

1. CC0 and MIT are preferred. A pack's licence applies only to that pack; do not assume every asset from a publisher has the same licence.
2. Preserve each downloaded archive's licence and attribution file. For MIT models, include the licence text with the shipped model.
3. Do not use scraped game assets, ripped GTA/Marvel/Disney assets, or assets whose redistribution rights are unclear.
4. Prefer GLB/glTF for browser delivery. Keep individual props small; use instancing for repeated foliage/lamps, compressed textures (KTX2 where practical), and meshopt/Draco where compatible.
5. Load district assets on demand. Avoid downloading every district's models on the initial world page.
6. Keep collision meshes simple and separate from visual meshes. Avoid physics on decorative props.
7. Validate model scale, forward axis, origin, texture colour space, CORS, skeleton compatibility, animation names and mobile frame rate.
8. Record exact source URL, creator, licence, local filename and date checked in this file before shipping any new asset.

## Current implementation state

- Railway environment GLBs already exist in `public/models`; see `public/models/ASSET-CREDITS.md`.
- District player avatars and world character preview now reference the same CodeLove male/female GLB URLs.
- The current district code selects idle/walk clips by animation name. Actual model render, exact clip names, scale/orientation and network animation sync still require browser validation.
- The pack links above are a sourcing shortlist, not a claim that all packs have been downloaded or imported.
