import * as THREE from "three";
import {
  createWoodTextures,
  createPlasterTextures,
  createMarbleTexture,
  createTileTexture,
  createArtworkTexture,
  createRugTexture,
  createContactShadowTexture,
} from "./textures.js";

export const ROOM_VIEWS = [
  {
    id: "living",
    label: "Living",
    title: "Living Salon",
    note: "Herringbone oak floor, linen sectional, travertine hearth & terrace light.",
    pos: [-1.45, 1.55, -0.35],
    target: [-4.6, 0.95, -2.65],
    overviewPos: [-9.2, 8.2, 9.8],
    overviewTarget: [-1.5, 0.6, -0.5],
  },
  {
    id: "kitchen",
    label: "Kitchen",
    title: "Kitchen & Dining",
    note: "Waterfall marble island, walnut cabinetry, oak table & brass pendant.",
    pos: [1.35, 1.58, -0.45],
    target: [4.2, 0.95, -2.75],
    overviewPos: [9.5, 8.0, 9.2],
    overviewTarget: [2.2, 0.6, -0.8],
  },
  {
    id: "bedroom",
    label: "Bedroom",
    title: "Primary Suite",
    note: "Low oak platform bed, oatmeal linen, nightstands & warm brass lamps.",
    pos: [-1.35, 1.48, 1.65],
    target: [-4.6, 0.85, 3.15],
    overviewPos: [-8.5, 6.8, 10.2],
    overviewTarget: [-3.4, 0.6, 2.8],
  },
  {
    id: "bath",
    label: "Bath",
    title: "Spa Bathroom",
    note: "Sculpted soaking tub, double vanity, round brass mirrors & walk-in glass.",
    pos: [1.45, 1.5, 1.75],
    target: [4.5, 0.85, 3.2],
    overviewPos: [8.8, 6.8, 10.0],
    overviewTarget: [3.2, 0.6, 2.8],
  },
  {
    id: "terrace",
    label: "Terrace",
    title: "Pool & Terrace",
    note: "Travertine deck, plunge pool, slatted pergola & Mediterranean olives.",
    pos: [5.4, 2.2, -9.2],
    target: [-0.8, 1.1, -3.0],
    overviewPos: [0.5, 9.5, -13.5],
    overviewTarget: [0, 0.7, -2.5],
  },
];

function box(w, h, d, mat, x = 0, y = 0, z = 0, cast = true, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

function addContactShadow(parent, tex, x, z, sx, sz, y = 0.015) {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.45,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(x, y, z);
  parent.add(plane);
}

function buildPlanterTree(matPot, matBark, matLeaf, height = 1.6) {
  const g = new THREE.Group();
  const potPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.24, 0.32),
    new THREE.Vector2(0.27, 0.38),
    new THREE.Vector2(0.23, 0.4),
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potPts, 18), matPot);
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.04, 14),
    matBark,
  );
  soil.position.y = 0.34;
  g.add(soil);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.04, height * 0.65, 8),
    matBark,
  );
  trunk.position.y = 0.35 + height * 0.32;
  trunk.rotation.z = 0.05;
  trunk.castShadow = true;
  g.add(trunk);

  const clusters = [
    [0.05, height * 0.88, 0, 0.28],
    [-0.14, height * 0.78, 0.12, 0.22],
    [0.18, height * 0.75, -0.1, 0.24],
    [-0.08, height * 0.96, -0.1, 0.19],
    [0.12, height * 0.92, 0.13, 0.18],
  ];
  const leafGeo = new THREE.DodecahedronGeometry(1, 0);
  clusters.forEach(([cx, cy, cz, r], i) => {
    const m = new THREE.Mesh(leafGeo, matLeaf);
    m.scale.set(r * 1.15, r * 0.78, r);
    m.position.set(cx, cy, cz);
    m.rotation.set(i * 0.5, i * 1.2, 0.2);
    m.castShadow = true;
    g.add(m);
  });
  return g;
}

function buildOutdoorTree(matBark, matLeaf, scale = 1, conifer = false) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.19 * scale, 2.2 * scale, 10),
    matBark,
  );
  trunk.position.y = 1.1 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  if (conifer) {
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry((1.25 - i * 0.24) * scale, 1.8 * scale, 10),
        matLeaf,
      );
      cone.position.y = (1.9 + i * 0.95) * scale;
      cone.castShadow = true;
      g.add(cone);
    }
  } else {
    const crowns = [
      [0, 2.6, 0, 1.35],
      [0.85, 2.25, 0.45, 0.95],
      [-0.78, 2.35, -0.35, 1.0],
      [0.2, 2.95, -0.5, 0.85],
    ];
    const geo = new THREE.DodecahedronGeometry(1, 1);
    crowns.forEach(([x, y, z, r], i) => {
      const m = new THREE.Mesh(geo, matLeaf);
      m.scale.set(r * scale * 1.2, r * scale * 0.65, r * scale);
      m.position.set(x * scale, y * scale, z * scale);
      m.rotation.y = i * 1.1;
      m.castShadow = true;
      g.add(m);
    });
  }
  return g;
}

export function buildHouseScene({
  palette,
  preset = "villa",
  maxAniso = 4,
  isSoftwareGl = false,
}) {
  const houseGroup = new THREE.Group();
  const wallH = 3.25;
  const wallT = 0.24;
  const hasPool = ["villa", "kitchen", "townhouse"].includes(preset);
  const isCabin = preset === "cabin";

  const woodTex = createWoodTextures(palette.floor, palette.floorDark, maxAniso);
  const plasterTex = createPlasterTextures(palette.wall, maxAniso);
  const marbleTex = createMarbleTexture(palette.stone, "#9c9488", maxAniso);
  const tileTex = createTileTexture(palette.stone, maxAniso);
  const artTex = createArtworkTexture(palette.accent, maxAniso);
  const rugTex = createRugTexture("#ded5c4", maxAniso);
  const shadowTex = createContactShadowTexture();

  const matFloor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.62,
    metalness: 0.04,
  });
  const matWall = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: plasterTex.map,
    bumpMap: plasterTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.9,
    metalness: 0.0,
  });
  const matCeiling = new THREE.MeshStandardMaterial({
    color: "#f2ece2",
    roughness: 0.94,
    metalness: 0.0,
  });
  const matTrim = new THREE.MeshStandardMaterial({
    color: palette.trim,
    roughness: 0.42,
    metalness: 0.35,
  });
  const matWood = new THREE.MeshStandardMaterial({
    color: palette.wood,
    roughness: 0.56,
    metalness: 0.05,
  });
  const matStone = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: marbleTex,
    roughness: 0.26,
    metalness: 0.06,
  });
  const matTile = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tileTex,
    roughness: 0.72,
    metalness: 0.02,
  });
  const matSofa = new THREE.MeshStandardMaterial({
    color: palette.sofa,
    roughness: 0.92,
    metalness: 0.0,
  });
  const matAccent = new THREE.MeshStandardMaterial({
    color: palette.accent,
    roughness: 0.78,
    metalness: 0.02,
  });
  const matBrass = new THREE.MeshStandardMaterial({
    color: "#c5a15a",
    roughness: 0.22,
    metalness: 0.92,
  });
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: "#dfecef",
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 0.22,
    roughness: 0.08,
    metalness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.55,
    depthWrite: false,
  });
  const matRug = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: rugTex,
    roughness: 0.96,
    metalness: 0.0,
  });
  const matArt = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: artTex,
    roughness: 0.78,
  });
  const matPot = new THREE.MeshStandardMaterial({
    color: "#b77451",
    roughness: 0.85,
  });
  const matBark = new THREE.MeshStandardMaterial({
    color: "#574331",
    roughness: 0.94,
  });
  const matLeaf = new THREE.MeshStandardMaterial({
    color: isCabin ? "#304a3b" : "#536947",
    roughness: 0.84,
  });
  const matLawn = new THREE.MeshStandardMaterial({
    color: isCabin ? "#3b4c39" : "#7d8864",
    roughness: 0.96,
  });
  const matLampGlow = new THREE.MeshStandardMaterial({
    color: "#fff5dc",
    emissive: new THREE.Color("#ffb864"),
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  const matFireGlow = new THREE.MeshStandardMaterial({
    color: "#ff9b42",
    emissive: new THREE.Color("#ff5b1f"),
    emissiveIntensity: 0.9,
    roughness: 0.5,
  });

  // ------------------------------------------------------------------
  // 1. Exterior Ground & Terrace Deck (extends seamlessly into fog)
  // ------------------------------------------------------------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), matLawn);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.18;
  ground.receiveShadow = true;
  houseGroup.add(ground);

  // Main house floor slab
  houseGroup.add(box(14.2, 0.2, 10.2, matFloor, 0, -0.1, 0, false, true));

  // Bathroom tiled floor (offset +0.02 Y to prevent Z-fighting)
  houseGroup.add(box(6.7, 0.03, 3.6, matTile, 3.55, 0.015, 3.1, false, true));

  // Exterior terrace deck stepping north (-Z) toward pool / forest
  const matDeck = isCabin ? matWood : matTile;
  houseGroup.add(box(15.2, 0.18, 5.4, matDeck, 0, -0.09, -7.7, false, true));

  // Shimmering plunge / infinity pool
  let waterMesh = null;
  if (hasPool) {
    // Pool coping stone border
    houseGroup.add(box(7.4, 0.14, 0.32, matStone, -1.6, 0.03, -6.35));
    houseGroup.add(box(7.4, 0.14, 0.32, matStone, -1.6, 0.03, -9.85));
    houseGroup.add(box(0.32, 0.14, 3.82, matStone, -5.2, 0.03, -8.1));
    houseGroup.add(box(0.32, 0.14, 3.82, matStone, 2.0, 0.03, -8.1));
    // Pool inner basin
    houseGroup.add(
      box(
        7.0,
        0.04,
        3.2,
        new THREE.MeshStandardMaterial({ color: "#1d5764", roughness: 0.4 }),
        -1.6,
        -0.01,
        -8.1,
        false,
        true,
      ),
    );
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: "#4397a8",
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.78,
      clearcoat: 0.9,
      depthWrite: false,
    });
    waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.95, 3.18, 1, 1), waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(-1.6, 0.06, -8.1);
    waterMesh.renderOrder = 2;
    houseGroup.add(waterMesh);
  }

  // Teak terrace loungers
  [3.6, 5.2].forEach((lx) => {
    const lounger = new THREE.Group();
    lounger.add(box(0.75, 0.12, 1.9, matWood, 0, 0.24, 0));
    lounger.add(box(0.68, 0.09, 1.32, matSofa, 0, 0.34, 0.22));
    const back = box(0.68, 0.09, 0.58, matSofa, 0, 0.49, -0.58);
    back.rotation.x = 0.48;
    lounger.add(back);
    [[-0.3, -0.78], [0.3, -0.78], [-0.3, 0.78], [0.3, 0.78]].forEach(([px, pz]) =>
      lounger.add(box(0.06, 0.24, 0.06, matWood, px, 0.12, pz)),
    );
    lounger.position.set(lx, 0.0, -7.8);
    houseGroup.add(lounger);
  });

  // Pergola timber beams above terrace
  if (hasPool) {
    const pergola = new THREE.Group();
    [-5.8, -0.6].forEach((px) => {
      pergola.add(box(0.18, 2.85, 0.18, matTrim, px, 1.42, -5.65));
    });
    pergola.add(box(5.6, 0.18, 0.2, matTrim, -3.2, 2.88, -5.65));
    for (let i = 0; i < 9; i++) {
      pergola.add(box(0.09, 0.12, 2.3, matWood, -5.5 + i * 0.58, 2.95, -5.65));
    }
    houseGroup.add(pergola);
  }

  // Outdoor landscape trees surrounding the property
  const trees = [
    [-11.5, -9.2, 1.15],
    [-9.2, 2.5, 0.95],
    [10.8, -7.5, 1.2],
    [10.5, 3.2, 1.05],
    [-3.5, -13.8, 1.25],
    [6.5, -13.2, 1.0],
  ];
  trees.forEach(([tx, tz, sc]) => {
    const tree = buildOutdoorTree(matBark, matLeaf, sc, isCabin);
    tree.position.set(tx, -0.18, tz);
    houseGroup.add(tree);
  });

  // ------------------------------------------------------------------
  // 2. Architectural Walls (Cutaway frontWallGroup + ceilingGroup)
  // ------------------------------------------------------------------
  const matWallExterior = isCabin
    ? new THREE.MeshStandardMaterial({ color: "#4e3c2f", roughness: 0.88 })
    : matWall;

  // Left & Right side walls
  houseGroup.add(box(wallT, wallH, 10.2, matWall, -7.0, wallH / 2, 0));
  houseGroup.add(box(wallT, wallH, 10.2, matWall, 7.0, wallH / 2, 0));

  // North glass terrace wall (-Z): framed steel columns + panoramic glass + headers
  houseGroup.add(box(14.2, 0.52, wallT, matWallExterior, 0, wallH - 0.26, -5.0));
  houseGroup.add(box(1.1, wallH - 0.52, wallT, matWallExterior, -6.55, (wallH - 0.52) / 2, -5.0));
  houseGroup.add(box(1.1, wallH - 0.52, wallT, matWallExterior, 6.55, (wallH - 0.52) / 2, -5.0));
  houseGroup.add(box(0.28, wallH - 0.52, wallT, matTrim, 0, (wallH - 0.52) / 2, -5.0));
  // Mullions & glass
  [-3.2, 3.2].forEach((mx) => {
    houseGroup.add(box(0.08, wallH - 0.52, 0.1, matTrim, mx, (wallH - 0.52) / 2, -5.0));
  });
  const northGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(11.9, wallH - 0.62),
    matGlass,
  );
  northGlass.position.set(0, (wallH - 0.52) / 2, -5.0);
  northGlass.renderOrder = 3;
  houseGroup.add(northGlass);

  // Low baseboards along side walls
  houseGroup.add(box(0.04, 0.14, 10.0, matWood, -6.86, 0.07, 0));
  houseGroup.add(box(0.04, 0.14, 10.0, matWood, 6.86, 0.07, 0));

  // Interior partition separating Living / Kitchen from Bedroom / Bath (z = 1.25) with wide arched openings
  const partZ = 1.25;
  houseGroup.add(box(4.8, wallH, 0.18, matWall, -4.5, wallH / 2, partZ));
  houseGroup.add(box(4.8, wallH, 0.18, matWall, 4.5, wallH / 2, partZ));
  // Overhead lintel across central hallway gap
  houseGroup.add(box(4.2, 0.65, 0.18, matWall, 0, wallH - 0.325, partZ));

  // Short divider between Bedroom & Spa Bath (x = 0, z = 1.3..4.9)
  houseGroup.add(box(0.18, wallH, 3.65, matWall, 0, wallH / 2, 3.1));

  // Short divider column between Living & Kitchen
  houseGroup.add(box(0.22, wallH, 1.5, matWall, 0, wallH / 2, -4.15));

  // Front South wall & Ceiling (hidden cleanly in dollhouse/floorplan mode!)
  const frontWallGroup = new THREE.Group();
  frontWallGroup.add(box(14.24, wallH, wallT, matWallExterior, 0, wallH / 2, 5.0));
  houseGroup.add(frontWallGroup);

  const ceilingGroup = new THREE.Group();
  ceilingGroup.add(box(14.3, 0.22, 10.3, matCeiling, 0, wallH + 0.11, 0, true, false));
  // Exposed timber ceiling beams inside
  [-4.8, -2.4, 0, 2.4, 4.8].forEach((bx) => {
    ceilingGroup.add(box(0.18, 0.16, 9.8, matWood, bx, wallH - 0.08, 0, false, false));
  });
  houseGroup.add(ceilingGroup);

  // ------------------------------------------------------------------
  // 3. LIVING SALON (x: -6.8..-0.2, z: -4.8..1.2)
  // ------------------------------------------------------------------
  // Woven area rug
  houseGroup.add(box(4.4, 0.024, 3.2, matRug, -4.0, 0.012, -2.2, false, true));

  // Sculptural fireplace & chimney breast on west wall (-6.86)
  const fireplace = new THREE.Group();
  fireplace.add(box(0.68, wallH, 2.15, matWall, -6.54, wallH / 2, -2.2));
  fireplace.add(box(0.84, 0.16, 2.4, matStone, -6.46, 0.08, -2.2));
  // Dark recessed firebox
  fireplace.add(
    box(
      0.34,
      0.78,
      1.1,
      new THREE.MeshStandardMaterial({ color: "#1d1b19", roughness: 0.95 }),
      -6.25,
      0.52,
      -2.2,
    ),
  );
  // Stylized glowing ember logs
  const log1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.06, 0.56, 8),
    matBark,
  );
  log1.rotation.x = Math.PI / 2;
  log1.position.set(-6.18, 0.24, -2.2);
  fireplace.add(log1);

  const fireMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.34, 8),
    matFireGlow,
  );
  fireMesh.position.set(-6.16, 0.42, -2.2);
  fireplace.add(fireMesh);

  // Framed architectural artwork above fireplace
  fireplace.add(box(0.06, 1.18, 0.96, matWood, -6.18, 2.02, -2.2));
  fireplace.add(box(0.07, 1.06, 0.84, matArt, -6.17, 2.02, -2.2, false, false));
  houseGroup.add(fireplace);

  // Composite 10-part L-Sectional Linen Sofa facing fireplace
  const sofa = new THREE.Group();
  // Walnut plinth base
  sofa.add(box(1.05, 0.12, 2.95, matWood, 0, 0.14, 0));
  sofa.add(box(0.9, 0.12, 1.05, matWood, -0.88, 0.14, 0.95));
  // 4 corner legs
  [[-0.45, -1.35], [0.45, -1.35], [-0.45, 1.35], [0.45, 1.35]].forEach(([lx, lz]) =>
    sofa.add(box(0.07, 0.1, 0.07, matTrim, lx, 0.05, lz)),
  );
  // Seat cushions
  [-0.92, 0, 0.92].forEach((cz) => {
    sofa.add(box(0.92, 0.22, 0.88, matSofa, -0.02, 0.32, cz));
  });
  sofa.add(box(0.9, 0.22, 0.95, matSofa, -0.92, 0.32, 0.92));
  // Backrest & cushions
  sofa.add(box(0.24, 0.62, 2.95, matSofa, 0.42, 0.52, 0));
  [-0.9, 0, 0.9].forEach((cz) => {
    const p = box(0.18, 0.38, 0.82, matSofa, 0.26, 0.59, cz);
    p.rotation.z = 0.14;
    sofa.add(p);
  });
  // Armrests & accent pillows
  sofa.add(box(1.0, 0.48, 0.22, matSofa, 0.02, 0.44, -1.42));
  sofa.add(box(0.16, 0.32, 0.32, matAccent, 0.12, 0.56, -1.12));
  sofa.add(box(0.16, 0.32, 0.32, matAccent, 0.12, 0.56, 1.15));
  sofa.position.set(-2.55, 0, -2.05);
  houseGroup.add(sofa);
  addContactShadow(houseGroup, shadowTex, -2.6, -2.0, 2.4, 3.6);

  // Travertine Cross-Leg Coffee Table + Vase + Books
  const coffee = new THREE.Group();
  coffee.add(box(1.05, 0.06, 1.45, matStone, 0, 0.36, 0));
  coffee.add(box(0.84, 0.34, 0.08, matStone, 0, 0.17, 0));
  coffee.add(box(0.08, 0.34, 1.12, matStone, 0, 0.17, 0));
  const vasePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.08, 0),
    new THREE.Vector2(0.13, 0.14),
    new THREE.Vector2(0.06, 0.26),
    new THREE.Vector2(0.075, 0.31),
  ];
  const vase = new THREE.Mesh(new THREE.LatheGeometry(vasePts, 16), matPot);
  vase.position.set(-0.1, 0.39, -0.2);
  vase.castShadow = true;
  coffee.add(vase);
  // Art books stack
  coffee.add(box(0.32, 0.04, 0.26, matAccent, 0.18, 0.41, 0.32));
  coffee.add(box(0.27, 0.035, 0.22, matSofa, 0.18, 0.448, 0.32));
  coffee.position.set(-4.35, 0, -2.2);
  houseGroup.add(coffee);
  addContactShadow(houseGroup, shadowTex, -4.35, -2.2, 1.5, 1.9);

  // Arched Brass Floor Lamp beside sofa
  const floorLamp = new THREE.Group();
  floorLamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.05, 18), matStone).translateY(0.025));
  floorLamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.72, 10), matBrass).translateY(0.88));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 16, 1, true), matLampGlow);
  shade.material.side = THREE.DoubleSide;
  shade.position.set(-0.22, 1.66, 0);
  floorLamp.add(shade);
  floorLamp.add(box(0.24, 0.02, 0.02, matBrass, -0.11, 1.75, 0));
  floorLamp.position.set(-2.0, 0, -3.95);
  houseGroup.add(floorLamp);

  // Potted indoor olive tree
  const indoorPlant = buildPlanterTree(matPot, matBark, matLeaf, 1.65);
  indoorPlant.position.set(-5.9, 0, -4.0);
  houseGroup.add(indoorPlant);

  // ------------------------------------------------------------------
  // 4. KITCHEN & DINING (x: 0.2..6.8, z: -4.8..1.2)
  // ------------------------------------------------------------------
  // Back wall cabinetry & open shelves along east wall (x = 6.5)
  const kitchenWall = new THREE.Group();
  kitchenWall.add(box(0.72, 0.9, 4.2, matWood, 6.5, 0.45, -2.4));
  kitchenWall.add(box(0.76, 0.06, 4.24, matStone, 6.48, 0.93, -2.4));
  // Tall pantry unit
  kitchenWall.add(box(0.74, 2.55, 1.0, matWood, 6.5, 1.275, -0.6));
  // Floating walnut shelves
  kitchenWall.add(box(0.32, 0.05, 2.6, matWood, 6.72, 1.65, -2.9));
  kitchenWall.add(box(0.32, 0.05, 2.6, matWood, 6.72, 2.15, -2.9));
  // Ceramic vessels on shelf
  [[-3.6, 1.78, 0.09], [-3.2, 1.75, 0.07], [-2.5, 2.28, 0.1]].forEach(([vz, vy, r]) => {
    const vessel = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, 0.22, 12), matSofa);
    vessel.position.set(6.7, vy, vz);
    kitchenWall.add(vessel);
  });
  // Brushed brass faucet
  kitchenWall.add(box(0.04, 0.34, 0.04, matBrass, 6.42, 1.12, -2.85));
  kitchenWall.add(box(0.18, 0.035, 0.035, matBrass, 6.34, 1.28, -2.85));
  houseGroup.add(kitchenWall);

  // Waterfall Carrara Marble Island
  const island = new THREE.Group();
  island.add(box(1.05, 0.9, 2.75, matWood, 0, 0.45, 0));
  island.add(box(1.16, 0.08, 2.86, matStone, 0, 0.94, 0));
  island.add(box(1.16, 0.94, 0.09, matStone, 0, 0.47, -1.4));
  island.add(box(1.16, 0.94, 0.09, matStone, 0, 0.47, 1.4));
  // Citrus bowl
  const bowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
    matSofa,
  );
  bowl.position.set(0.05, 1.15, -0.35);
  island.add(bowl);
  const lemonMat = new THREE.MeshStandardMaterial({ color: "#e5c349", roughness: 0.45 });
  [[0, 1.02, -0.35], [0.09, 1.03, -0.4], [-0.07, 1.04, -0.3]].forEach(([lx, ly, lz]) => {
    const lemon = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), lemonMat);
    lemon.scale.set(1.2, 0.9, 0.9);
    lemon.position.set(lx, ly, lz);
    island.add(lemon);
  });
  island.position.set(4.55, 0, -2.6);
  houseGroup.add(island);
  addContactShadow(houseGroup, shadowTex, 4.55, -2.6, 1.6, 3.2);

  // 3 Walnut Bar Stools
  [-3.4, -2.6, -1.8].forEach((sz) => {
    const stool = new THREE.Group();
    stool.add(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.18, 0.06, 16), matWood).translateY(0.66));
    [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]].forEach(([lx, lz]) =>
      stool.add(box(0.04, 0.65, 0.04, matTrim, lx, 0.325, lz)),
    );
    stool.add(box(0.24, 0.02, 0.02, matBrass, 0, 0.22, -0.12));
    stool.position.set(3.75, 0, sz);
    houseGroup.add(stool);
  });

  // Oak Dining Table & 4 Curved Chairs
  const dining = new THREE.Group();
  dining.add(box(1.1, 0.06, 2.1, matWood, 0, 0.74, 0));
  [[-0.44, -0.88], [0.44, -0.88], [-0.44, 0.88], [0.44, 0.88]].forEach(([lx, lz]) =>
    dining.add(box(0.07, 0.73, 0.07, matWood, lx, 0.365, lz)),
  );
  // 4 dining chairs
  [[-0.68, -0.52, Math.PI / 2], [-0.68, 0.52, Math.PI / 2], [0.68, -0.52, -Math.PI / 2], [0.68, 0.52, -Math.PI / 2]].forEach(([cx, cz, rot]) => {
    const ch = new THREE.Group();
    ch.add(box(0.46, 0.05, 0.44, matSofa, 0, 0.46, 0));
    ch.add(box(0.46, 0.36, 0.05, matWood, 0, 0.66, -0.2));
    [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].forEach(([lx, lz]) =>
      ch.add(box(0.04, 0.45, 0.04, matWood, lx, 0.225, lz)),
    );
    ch.position.set(cx, 0, cz);
    ch.rotation.y = rot;
    dining.add(ch);
  });
  dining.position.set(1.9, 0, -2.55);
  houseGroup.add(dining);
  addContactShadow(houseGroup, shadowTex, 1.9, -2.55, 2.1, 2.5);

  // Brass Pendant Light above dining table
  const pendant = new THREE.Group();
  pendant.add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.15, 6), matBrass).translateY(2.65));
  const dome = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.2, 20, 1, true),
    matBrass,
  );
  dome.material.side = THREE.DoubleSide;
  dome.position.y = 2.02;
  pendant.add(dome);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), matLampGlow);
  bulb.position.y = 1.96;
  pendant.add(bulb);
  pendant.position.set(1.9, 0, -2.55);
  houseGroup.add(pendant);

  // ------------------------------------------------------------------
  // 5. PRIMARY BEDROOM SUITE (x: -6.8..-0.2, z: 1.4..4.8)
  // ------------------------------------------------------------------
  houseGroup.add(box(3.3, 0.024, 2.8, matRug, -4.3, 0.012, 3.1, false, true));

  const bed = new THREE.Group();
  bed.add(box(2.15, 0.24, 2.05, matWood, 0, 0.14, 0));
  bed.add(box(0.14, 1.15, 2.35, matSofa, -1.04, 0.62, 0)); // upholstered headboard
  bed.add(box(1.95, 0.28, 1.9, matSofa, 0.02, 0.38, 0)); // mattress
  bed.add(box(1.5, 0.09, 1.96, matAccent, 0.32, 0.52, 0)); // folded throw blanket
  // Pillows
  [-0.5, 0.5].forEach((pz) => {
    bed.add(box(0.45, 0.16, 0.72, matCeiling, -0.68, 0.59, pz));
  });
  // Twin nightstands + glowing brass lamps
  [-1.42, 1.42].forEach((pz) => {
    bed.add(box(0.48, 0.44, 0.48, matWood, -0.82, 0.22, pz));
    bed.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.18, 12), matBrass).translateX(-0.82).translateY(0.53).translateZ(pz));
    bed.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.18, 14), matLampGlow).translateX(-0.82).translateY(0.7).translateZ(pz));
  });
  bed.position.set(-5.35, 0, 3.1);
  houseGroup.add(bed);
  addContactShadow(houseGroup, shadowTex, -5.3, 3.1, 2.8, 2.6);

  // Wardrobe along south/interior corner
  houseGroup.add(box(1.9, 2.35, 0.58, matWood, -2.1, 1.175, 1.65));
  houseGroup.add(box(0.03, 0.42, 0.04, matBrass, -2.2, 1.15, 1.95));
  houseGroup.add(box(0.03, 0.42, 0.04, matBrass, -2.0, 1.15, 1.95));

  // ------------------------------------------------------------------
  // 6. SPA BATHROOM (x: 0.2..6.8, z: 1.4..4.8)
  // ------------------------------------------------------------------
  // Sculpted Freestanding Soaking Tub (LatheGeometry)
  const tubGroup = new THREE.Group();
  const tubPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.55, 0),
    new THREE.Vector2(0.68, 0.3),
    new THREE.Vector2(0.72, 0.58),
    new THREE.Vector2(0.62, 0.6),
    new THREE.Vector2(0.52, 0.18),
    new THREE.Vector2(0.01, 0.15),
  ];
  const tubGeo = new THREE.LatheGeometry(tubPts, 24);
  const matPorcelain = new THREE.MeshPhysicalMaterial({
    color: "#f7f5ef",
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 0.7,
  });
  const tub = new THREE.Mesh(tubGeo, matPorcelain);
  tub.scale.set(1.25, 1, 0.78);
  tub.castShadow = true;
  tub.receiveShadow = true;
  tubGroup.add(tub);
  // Tub brass filler
  tubGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.85, 10), matBrass).translateX(0.95).translateY(0.42));
  tubGroup.add(box(0.22, 0.035, 0.035, matBrass, 0.85, 0.84, 0));
  tubGroup.position.set(5.35, 0.03, 3.65);
  houseGroup.add(tubGroup);
  addContactShadow(houseGroup, shadowTex, 5.35, 3.65, 2.2, 1.4, 0.04);

  // Double Travertine Vanity + Dual Mirrors
  const vanity = new THREE.Group();
  vanity.add(box(2.1, 0.62, 0.56, matWood, 0, 0.5, 0));
  vanity.add(box(2.18, 0.07, 0.6, matStone, 0, 0.84, 0));
  [-0.55, 0.55].forEach((bx) => {
    vanity.add(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.11, 18), matPorcelain).translateX(bx).translateY(0.93));
    vanity.add(box(0.03, 0.22, 0.03, matBrass, bx, 0.99, -0.22));
    // Round brass mirror
    vanity.add(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 10, 28), matBrass).translateX(bx).translateY(1.68).translateZ(-0.26));
    vanity.add(
      new THREE.Mesh(
        new THREE.CircleGeometry(0.34, 24),
        new THREE.MeshStandardMaterial({ color: "#cbd6d8", metalness: 0.94, roughness: 0.06 }),
      ).translateX(bx).translateY(1.68).translateZ(-0.255),
    );
  });
  vanity.position.set(2.35, 0.03, 1.66);
  houseGroup.add(vanity);

  // Walk-in Glass Shower Divider
  const showerGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.2), matGlass);
  showerGlass.position.set(4.15, 1.13, 2.15);
  showerGlass.rotation.y = Math.PI / 2;
  showerGlass.renderOrder = 3;
  houseGroup.add(showerGlass);
  houseGroup.add(box(0.04, 2.2, 0.04, matBrass, 4.15, 1.13, 2.9));

  // Small wooden bath stool with folded towels
  houseGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.42, 14), matWood).translateX(4.35).translateY(0.24).translateZ(3.9));
  houseGroup.add(box(0.26, 0.08, 0.22, matSofa, 4.35, 0.49, 3.9));

  // ------------------------------------------------------------------
  // 7. Interactive Room Hotspot Pins (invisible raycast helpers optional)
  // ------------------------------------------------------------------
  const lampMaterials = [matLampGlow];

  function dispose() {
    houseGroup.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material?.dispose();
      }
    });
    [woodTex.map, woodTex.bumpMap, plasterTex.map, plasterTex.bumpMap, marbleTex, tileTex, artTex, rugTex, shadowTex].forEach((t) =>
      t?.dispose(),
    );
  }

  return {
    houseGroup,
    ceilingGroup,
    frontWallGroup,
    waterMesh,
    lampMaterials,
    fireMesh,
    dispose,
  };
}
