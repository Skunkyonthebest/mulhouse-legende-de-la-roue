import * as THREE from 'three';
import {
  WORLD_HALF_SIZE,
  createColliderBox,
  createMonumentZone,
} from '../contracts.js';

/**
 * Génère une texture procédurale de pavés mulhousiens pour la Place de la Réunion.
 */
function createCobbleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#4c4654';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 16;
  const cols = 8;
  const h = 256 / rows;
  const w = 256 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (w * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 78 + ((r * 17 + c * 31) % 24);
      ctx.fillStyle = `rgb(${shade + 6}, ${shade}, ${shade + 10})`;
      ctx.fillRect(c * w + offset + 1, r * h + 1, w - 2, h - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Génère une texture de façade éclairée au crépuscule (fenêtres chaudes).
 */
function createFacadeTexture(baseHex, windowCols = 4, windowRows = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Légères bandes architecturales horizontales
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  for (let r = 0; r < windowRows; r++) {
    ctx.fillRect(0, Math.floor((r * 256) / windowRows), 256, 4);
  }

  const padX = 256 / (windowCols * 2 + 1);
  const padY = 256 / (windowRows * 2 + 1);

  for (let r = 0; r < windowRows; r++) {
    for (let c = 0; c < windowCols; c++) {
      const x = padX + c * padX * 2;
      const y = padY + r * padY * 2;
      const lit = (r * 7 + c * 13) % 3 !== 0;
      // Cadre
      ctx.fillStyle = 'rgba(40, 28, 36, 0.55)';
      ctx.fillRect(x - 2, y - 2, padX + 4, padY + 4);
      // Vitre
      ctx.fillStyle = lit ? '#ffcf7d' : '#2e2b44';
      ctx.fillRect(x, y, padX, padY);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Construit le centre-ville de Mulhouse en volumes stylisés (échelle 1 unité = 1 mètre).
 */
export function createMulhouseWorld(scene, patrimoineData) {
  const root = new THREE.Group();
  root.name = 'MulhouseWorld';
  scene.add(root);

  const colliders = [];
  const cameraCollisionMeshes = [];
  const monuments = [];
  const geometries = [];
  const materials = [];
  const textures = [];

  const trackGeo = (g) => {
    geometries.push(g);
    return g;
  };
  const trackMat = (m) => {
    materials.push(m);
    return m;
  };
  const trackTex = (t) => {
    textures.push(t);
    return t;
  };

  // Helper pour trouver les métadonnées depuis patrimoine.json
  const monumentMeta = new Map(
    (patrimoineData?.monuments ?? []).map((m) => [m.id, m])
  );
  const registerMonument = (id, x, z, radius) => {
    const meta = monumentMeta.get(id);
    monuments.push(
      createMonumentZone({
        id,
        name: meta?.nom ?? id,
        subtitle: meta?.sousTitre ?? '',
        x,
        y: 0,
        z,
        radius,
      })
    );
  };

  // --- Matériaux partagés ---
  const cobbleTex = trackTex(createCobbleTexture());
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: cobbleTex,
      roughness: 0.92,
      metalness: 0.05,
    })
  );

  const plazaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x736877,
      roughness: 0.85,
    })
  );

  const hdvTex = trackTex(createFacadeTexture('#b95a63', 5, 3));
  const hdvMat = trackMat(
    new THREE.MeshStandardMaterial({ map: hdvTex, roughness: 0.78 })
  );

  const templeStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb79f84, roughness: 0.86 })
  );
  const templeDarkRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2d3a46, roughness: 0.7 })
  );

  const europeTex = trackTex(createFacadeTexture('#8f99ad', 6, 8));
  const europeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: europeTex,
      roughness: 0.55,
      metalness: 0.25,
    })
  );

  const biblioTex = trackTex(createFacadeTexture('#cfb697', 5, 3));
  const biblioMat = trackMat(
    new THREE.MeshStandardMaterial({ map: biblioTex, roughness: 0.8 })
  );

  const museeTex = trackTex(createFacadeTexture('#d2a77d', 5, 3));
  const museeMat = trackMat(
    new THREE.MeshStandardMaterial({ map: museeTex, roughness: 0.8 })
  );

  const roofTerracottaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6f322a, roughness: 0.82 })
  );
  const roofSlateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x353c4d, roughness: 0.75 })
  );
  const stoneTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.8 })
  );
  const wheelRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd92b2b,
      emissive: 0x5c0d0d,
      emissiveIntensity: 0.6,
      roughness: 0.45,
    })
  );
  const goldAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4bd4f,
      emissive: 0x5c3c08,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      metalness: 0.5,
    })
  );

  // Helper pour ajouter une boîte solide + collider AABB
  const sharedUnitBox = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const addSolidBox = ({
    id,
    x,
    y,
    z,
    w,
    h,
    d,
    material,
    climbable = true,
    monumentId = null,
    castShadow = true,
    receiveShadow = true,
  }) => {
    const mesh = new THREE.Mesh(sharedUnitBox, material);
    mesh.position.set(x, y + h * 0.5, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    root.add(mesh);
    cameraCollisionMeshes.push(mesh);

    colliders.push(
      createColliderBox({
        id,
        minX: x - w * 0.5,
        maxX: x + w * 0.5,
        minY: y,
        maxY: y + h,
        minZ: z - d * 0.5,
        maxZ: z + d * 0.5,
        climbable,
        monumentId,
      })
    );
    return mesh;
  };

  // --- 1. Sol principal & Place de la Réunion ---
  const groundGeo = trackGeo(
    new THREE.PlaneGeometry(WORLD_HALF_SIZE * 2 + 40, WORLD_HALF_SIZE * 2 + 40)
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.receiveShadow = true;
  root.add(ground);
  cameraCollisionMeshes.push(ground);

  // Esplanade centrale légèrement surélevée visuellement
  const plazaGeo = trackGeo(new THREE.CylinderGeometry(24, 24.5, 0.14, 24));
  const plaza = new THREE.Mesh(plazaGeo, plazaMat);
  plaza.position.set(0, 0.07, 4);
  plaza.receiveShadow = true;
  root.add(plaza);

  // Fontaine du Hallebardier au centre de la Place de la Réunion
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0, 2);
  const basinGeo = trackGeo(new THREE.CylinderGeometry(3.6, 4.0, 1.1, 8));
  const basin = new THREE.Mesh(basinGeo, stoneTrimMat);
  basin.position.y = 0.55;
  basin.castShadow = true;
  basin.receiveShadow = true;
  fountainGroup.add(basin);

  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4bb2c9,
      emissive: 0x164152,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.3,
    })
  );
  const waterGeo = trackGeo(new THREE.CylinderGeometry(3.1, 3.1, 0.15, 8));
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = 0.98;
  fountainGroup.add(water);

  const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.65, 0.85, 3.2, 8));
  const pillar = new THREE.Mesh(pillarGeo, stoneTrimMat);
  pillar.position.y = 2.1;
  pillar.castShadow = true;
  fountainGroup.add(pillar);

  const statueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c726b, roughness: 0.5, metalness: 0.45 })
  );
  const statueBodyGeo = trackGeo(new THREE.CylinderGeometry(0.35, 0.42, 1.8, 8));
  const statueBody = new THREE.Mesh(statueBodyGeo, statueMat);
  statueBody.position.y = 4.55;
  statueBody.castShadow = true;
  fountainGroup.add(statueBody);

  const statueHeadGeo = trackGeo(new THREE.SphereGeometry(0.28, 10, 10));
  const statueHead = new THREE.Mesh(statueHeadGeo, statueMat);
  statueHead.position.y = 5.65;
  fountainGroup.add(statueHead);

  // Hallebarde
  const halberdGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 6));
  const halberd = new THREE.Mesh(halberdGeo, goldAccentMat);
  halberd.position.set(0.45, 5.1, 0);
  fountainGroup.add(halberd);

  root.add(fountainGroup);
  colliders.push(
    createColliderBox({
      id: 'fontaine-hallebardier',
      minX: -3.6,
      maxX: 3.6,
      minY: 0,
      maxY: 1.2,
      minZ: 2 - 3.6,
      maxZ: 2 + 3.6,
      climbable: true,
      monumentId: 'place-reunion',
    })
  );
  registerMonument('place-reunion', 0, 2, 22);

  // --- 2. Hôtel de Ville (Nord de la place, z = -22) ---
  addSolidBox({
    id: 'hdv-corps',
    x: 0,
    y: 0,
    z: -22,
    w: 26,
    h: 13.5,
    d: 14,
    material: hdvMat,
    monumentId: 'hotel-de-ville',
  });
  // Double escalier couvert emblématique
  addSolidBox({
    id: 'hdv-escalier',
    x: 0,
    y: 0,
    z: -13.2,
    w: 11,
    h: 4.5,
    d: 3.8,
    material: stoneTrimMat,
    monumentId: 'hotel-de-ville',
  });
  // Toit à deux pans symétrique de l'Hôtel de Ville
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-7.6, 0);
  roofShape.lineTo(7.6, 0);
  roofShape.lineTo(0, 6.2);
  roofShape.closePath();
  const hdvRoofGeo = trackGeo(
    new THREE.ExtrudeGeometry(roofShape, {
      depth: 26.8,
      bevelEnabled: false,
    })
  );
  hdvRoofGeo.center();
  const hdvRoof = new THREE.Mesh(hdvRoofGeo, roofTerracottaMat);
  hdvRoof.rotation.y = Math.PI * 0.5;
  hdvRoof.position.set(0, 16.5, -22);
  hdvRoof.castShadow = true;
  hdvRoof.receiveShadow = true;
  root.add(hdvRoof);

  // Blason de la Roue de Mulhouse sur la façade sud de l'Hôtel de Ville
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(0, 9.5, -14.8);
  const shieldGeo = trackGeo(new THREE.BoxGeometry(3.2, 3.8, 0.35));
  const shield = new THREE.Mesh(shieldGeo, stoneTrimMat);
  wheelGroup.add(shield);

  const rimGeo = trackGeo(new THREE.TorusGeometry(1.15, 0.16, 10, 20));
  const rim = new THREE.Mesh(rimGeo, wheelRedMat);
  rim.position.z = 0.24;
  wheelGroup.add(rim);

  const spokeGeo = trackGeo(new THREE.BoxGeometry(2.3, 0.16, 0.14));
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(spokeGeo, wheelRedMat);
    spoke.position.z = 0.24;
    spoke.rotation.z = (i * Math.PI) / 4;
    wheelGroup.add(spoke);
  }
  root.add(wheelGroup);
  registerMonument('hotel-de-ville', 0, -20, 22);

  // --- 3. Temple Saint-Étienne (Sud de la place, z = 40) ---
  // Nef principale
  addSolidBox({
    id: 'temple-nef',
    x: 0,
    y: 0,
    z: 42,
    w: 22,
    h: 18,
    d: 28,
    material: templeStoneMat,
    monumentId: 'temple-saint-etienne',
  });
  // Base de la tour-clocher (façade nord, face à la Place)
  addSolidBox({
    id: 'temple-tour-base',
    x: 0,
    y: 0,
    z: 27,
    w: 11,
    h: 30,
    d: 10,
    material: templeStoneMat,
    monumentId: 'temple-saint-etienne',
  });
  // Étage supérieur de la tour
  addSolidBox({
    id: 'temple-tour-haut',
    x: 0,
    y: 30,
    z: 27,
    w: 7.4,
    h: 12,
    d: 7.4,
    material: templeStoneMat,
    monumentId: 'temple-saint-etienne',
  });
  // Flèche néo-gothique (visuelle + collider central escaladable)
  const spireGeo = trackGeo(new THREE.ConeGeometry(4.2, 18, 8));
  const spire = new THREE.Mesh(spireGeo, templeDarkRoofMat);
  spire.position.set(0, 51, 27);
  spire.castShadow = true;
  root.add(spire);
  colliders.push(
    createColliderBox({
      id: 'temple-fleche',
      minX: -2.2,
      maxX: 2.2,
      minY: 42,
      maxY: 56,
      minZ: 24.8,
      maxZ: 29.2,
      climbable: true,
      monumentId: 'temple-saint-etienne',
    })
  );
  // Rosace lumineuse
  const roseGeo = trackGeo(new THREE.CircleGeometry(2.6, 16));
  const roseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffc766,
      emissive: 0xd98026,
      emissiveIntensity: 0.75,
    })
  );
  const rose = new THREE.Mesh(roseGeo, roseMat);
  rose.position.set(0, 14.5, 21.92);
  rose.rotation.y = Math.PI;
  root.add(rose);
  registerMonument('temple-saint-etienne', 0, 36, 26);

  // --- 4. Tour de l'Europe (Nord-Ouest, repère vertical majeur) ---
  addSolidBox({
    id: 'tour-europe-socle',
    x: -58,
    y: 0,
    z: -56,
    w: 22,
    h: 8,
    d: 22,
    material: stoneTrimMat,
    monumentId: 'tour-europe',
  });
  addSolidBox({
    id: 'tour-europe-fut',
    x: -58,
    y: 8,
    z: -56,
    w: 14,
    h: 52,
    d: 14,
    material: europeMat,
    monumentId: 'tour-europe',
  });
  // Couronne panoramique au sommet
  const crownGeo = trackGeo(new THREE.CylinderGeometry(8.5, 7.2, 5.5, 6));
  const crown = new THREE.Mesh(crownGeo, stoneTrimMat);
  crown.position.set(-58, 62.75, -56);
  crown.castShadow = true;
  root.add(crown);
  const antennaGeo = trackGeo(new THREE.CylinderGeometry(0.25, 0.45, 9, 6));
  const antenna = new THREE.Mesh(antennaGeo, goldAccentMat);
  antenna.position.set(-58, 70, -56);
  root.add(antenna);
  registerMonument('tour-europe', -58, -56, 24);

  // --- 5. Bibliothèque Grand'Rue (Est) ---
  addSolidBox({
    id: 'biblio-corps',
    x: 54,
    y: 0,
    z: -14,
    w: 18,
    h: 15,
    d: 26,
    material: biblioMat,
    monumentId: 'bibliotheque-grand-rue',
  });
  addSolidBox({
    id: 'biblio-toit',
    x: 54,
    y: 15,
    z: -14,
    w: 16.5,
    h: 3.5,
    d: 24.5,
    material: roofSlateMat,
    monumentId: 'bibliotheque-grand-rue',
  });
  registerMonument('bibliotheque-grand-rue', 54, -14, 22);

  // --- 6. Musée de l'Impression sur Étoffes (Sud-Est) ---
  addSolidBox({
    id: 'musee-etoffes-corps',
    x: 48,
    y: 0,
    z: 48,
    w: 24,
    h: 14,
    d: 18,
    material: museeMat,
    monumentId: 'musee-etoffes',
  });
  addSolidBox({
    id: 'musee-etoffes-toit',
    x: 48,
    y: 14,
    z: 48,
    w: 22.4,
    h: 3,
    d: 16.4,
    material: roofTerracottaMat,
    monumentId: 'musee-etoffes',
  });
  // Bannières textiles colorées sur la façade du Musée
  const bannerColors = [0xe84855, 0xf9dc5c, 0x3185fc, 0x9b5de5];
  const bannerGeo = trackGeo(new THREE.BoxGeometry(1.8, 6.2, 0.2));
  bannerColors.forEach((hex, idx) => {
    const bMat = trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.7 }));
    const banner = new THREE.Mesh(bannerGeo, bMat);
    banner.position.set(41 + idx * 4.6, 8.2, 38.85);
    root.add(banner);
  });
  registerMonument('musee-etoffes', 48, 48, 22);

  // --- 7. Axe du Tramway de Mulhouse (Ouest de la Place, x = -28) ---
  const railMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8e99a6, metalness: 0.75, roughness: 0.35 })
  );
  const railGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.08, WORLD_HALF_SIZE * 2));
  for (const offset of [-0.75, 0.75]) {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(-28 + offset, 0.04, 0);
    root.add(rail);
  }
  // Quai de station
  addSolidBox({
    id: 'tram-quai',
    x: -32.2,
    y: 0,
    z: 6,
    w: 3.4,
    h: 0.55,
    d: 26,
    material: stoneTrimMat,
    climbable: false,
    monumentId: 'tramway-mulhouse',
  });
  // Rame stylisée jaune & rouge du Tramway de Mulhouse
  const tramYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.45, metalness: 0.2 })
  );
  const tramRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.45 })
  );
  addSolidBox({
    id: 'tram-rame',
    x: -28,
    y: 0.2,
    z: 6,
    w: 2.6,
    h: 3.1,
    d: 20,
    material: tramYellowMat,
    climbable: true,
    monumentId: 'tramway-mulhouse',
  });
  const tramStripe = new THREE.Mesh(sharedUnitBox, tramRedMat);
  tramStripe.position.set(-28, 3.38, 6);
  tramStripe.scale.set(2.45, 0.26, 19.6);
  root.add(tramStripe);
  registerMonument('tramway-mulhouse', -28, 6, 18);

  // --- 8. Îlots mulhousiens de périphérie (cadre urbain & toits de parkour) ---
  const housePalettes = ['#c78d75', '#d6b68d', '#b8827a', '#9ea5b8', '#c8a88a'];
  const houseMats = housePalettes.map((hex) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(createFacadeTexture(hex, 4, 3)),
        roughness: 0.85,
      })
    )
  );

  const perimeterBlocks = [
    // Ouest (au-delà du tramway)
    { x: -64, z: 10, w: 18, h: 12, d: 28 },
    { x: -64, z: 48, w: 20, h: 14, d: 24 },
    { x: -64, z: -22, w: 18, h: 11, d: 20 },
    // Nord
    { x: -24, z: -64, w: 22, h: 13, d: 18 },
    { x: 18, z: -64, w: 26, h: 15, d: 18 },
    { x: 56, z: -58, w: 20, h: 12, d: 22 },
    // Est (rue commerçante / Grand'Rue)
    { x: 76, z: 18, w: 16, h: 13, d: 24 },
    { x: 34, z: 16, w: 12, h: 9.5, d: 14 }, // Petit immeuble tremplin vers les toits !
    // Sud
    { x: -26, z: 74, w: 24, h: 13, d: 18 },
    { x: 18, z: 78, w: 24, h: 14, d: 16 },
    // Bordure basse entourant la zone 220x220 pour éviter de tomber hors carte
    { x: 0, z: -106, w: 210, h: 10, d: 8 },
    { x: 0, z: 106, w: 210, h: 10, d: 8 },
    { x: -106, z: 0, w: 8, h: 10, d: 210 },
    { x: 106, z: 0, w: 8, h: 10, d: 210 },
  ];

  perimeterBlocks.forEach((b, idx) => {
    addSolidBox({
      id: `ilot-${idx}`,
      x: b.x,
      y: 0,
      z: b.z,
      w: b.w,
      h: b.h,
      d: b.d,
      material: houseMats[idx % houseMats.length],
      climbable: true,
    });
  });

  // --- 9. Lampadaires crépusculaires en InstancedMesh (3 draw calls au total) ---
  const lampPositions = [
    [-16, -8], [16, -8], [-16, 14], [16, 14],
    [-12, 24], [12, 24], [-22, -26], [22, -26],
    [-22, -44], [22, -44], [-38, -10], [-38, 22],
    [-38, 48], [32, -28], [32, 2], [32, 34],
    [66, 2], [66, 36], [-42, -38], [8, 60],
  ];

  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 5.2, 6));
  const poleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x252834, metalness: 0.6, roughness: 0.45 })
  );
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.38, 8, 8));
  const bulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffdf9a,
      emissive: 0xffb347,
      emissiveIntensity: 2.2,
    })
  );

  const polesInst = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
  const bulbsInst = new THREE.InstancedMesh(bulbGeo, bulbMat, lampPositions.length);
  const dummy = new THREE.Object3D();

  lampPositions.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, 2.6, lz);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    polesInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 5.4, lz);
    dummy.updateMatrix();
    bulbsInst.setMatrixAt(idx, dummy.matrix);
  });
  polesInst.instanceMatrix.needsUpdate = true;
  bulbsInst.instanceMatrix.needsUpdate = true;
  root.add(polesInst, bulbsInst);

  // Quelques lumières ponctuelles stratégiques pour la chaleur sur la Place
  const plazaWarmLight = new THREE.PointLight(0xffb566, 28, 38, 1.5);
  plazaWarmLight.position.set(0, 7.5, 2);
  root.add(plazaWarmLight);

  const hdvWarmLight = new THREE.PointLight(0xffa458, 24, 34, 1.5);
  hdvWarmLight.position.set(0, 9, -11);
  root.add(hdvWarmLight);

  // --- 10. Arbres stylisés en InstancedMesh (2 draw calls) ---
  const treePositions = [
    [-20, 26], [22, 26], [28, -32], [-44, -22],
    [34, 54], [-18, 56], [62, 26], [-44, 34],
  ];
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.4, 2.6, 6));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x543c2c, roughness: 0.9 }));
  const crownTreeGeo = trackGeo(new THREE.DodecahedronGeometry(2.1, 0));
  const crownTreeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x355c42, roughness: 0.85 }));

  const trunksInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  const crownsInst = new THREE.InstancedMesh(crownTreeGeo, crownTreeMat, treePositions.length);
  treePositions.forEach(([tx, tz], idx) => {
    dummy.position.set(tx, 1.3, tz);
    dummy.updateMatrix();
    trunksInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 3.8, tz);
    dummy.updateMatrix();
    crownsInst.setMatrixAt(idx, dummy.matrix);
  });
  trunksInst.instanceMatrix.needsUpdate = true;
  crownsInst.instanceMatrix.needsUpdate = true;
  root.add(trunksInst, crownsInst);

  /**
   * Retourne le monument le plus proche si le joueur est dans son rayon.
   */
  function findActiveMonument(pos) {
    let best = null;
    let bestDistSq = Infinity;
    for (const m of monuments) {
      const dx = pos.x - m.center.x;
      const dz = pos.z - m.center.z;
      const dSq = dx * dx + dz * dz;
      if (dSq <= m.radius * m.radius && dSq < bestDistSq) {
        best = m;
        bestDistSq = dSq;
      }
    }
    return best;
  }

  return {
    root,
    colliders,
    cameraCollisionMeshes,
    monuments,
    findActiveMonument,
    dispose() {
      scene.remove(root);
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
