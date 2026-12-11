// Open-world asset adapter for PULSE AI CITY.
// Models are Kenney CC0 assets mirrored in the archived Liberty State sample repo.
// Only the CC0 model files are loaded; no GTA/Rockstar content or gameplay code is used.
const ASSET_ROOT = "https://raw.githubusercontent.com/DobriySok/liberty-state/main/assets/kaykit/";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export async function addOpenWorldAssets(THREE, scene, loader, buildingSpecs) {
  const names = [
    "building-A", "building-B", "building-C", "building-D",
    "building-E", "building-F", "building-G", "building-H",
    "car-sedan", "car-taxi", "car-police", "car-hatchback", "car-stationwagon"
  ];
  const loaded = new Map();
  await Promise.all(names.map(async name => {
    try {
      const gltf = await loader.loadAsync(ASSET_ROOT + name + ".glb");
      loaded.set(name, gltf.scene);
    } catch (error) {
      console.warn("Optional open-world model unavailable:", name, error);
    }
  }));

  const loadedBuildingIndices = [];
  const buildingNames = names.slice(0, 8);
  for (let i = 0; i < buildingSpecs.length; i++) {
    const spec = buildingSpecs[i];
    const name = buildingNames[i % buildingNames.length];
    const source = loaded.get(name);
    if (!source) continue;

    const bounds = new THREE.Box3().setFromObject(source);
    const size = bounds.getSize(new THREE.Vector3());
    const footprint = Math.max(size.x, size.z, 0.01);
    const scale = clamp(spec.width / footprint, 2.4, 5.2);
    const tierHeight = Math.max(1, size.y * scale);
    const tiers = clamp(Math.ceil(spec.height / tierHeight), 1, 5);

    for (let tier = 0; tier < tiers; tier++) {
      const model = source.clone(true);
      model.scale.setScalar(scale);
      model.rotation.y = spec.rotation || 0;
      model.position.set(spec.x, tier * tierHeight - bounds.min.y * scale, spec.z);
      model.traverse(object => {
        if (object.isMesh) {
          object.castShadow = false;
          object.receiveShadow = true;
        }
      });
      scene.add(model);
    }
    loadedBuildingIndices.push(i);
  }

  const carSpecs = [
    { name: "car-sedan", x: -3.1, z: 8, rotation: Math.PI / 2 },
    { name: "car-taxi", x: 3.1, z: 8, rotation: -Math.PI / 2 },
    { name: "car-hatchback", x: 52, z: 27, rotation: 0 },
    { name: "car-stationwagon", x: -52, z: 25, rotation: 0 },
    { name: "car-police", x: 18, z: 52, rotation: Math.PI / 2 }
  ];
  let carsLoaded = 0;
  const vehicles = [];
  for (const spec of carSpecs) {
    const source = loaded.get(spec.name);
    if (!source) continue;
    const bounds = new THREE.Box3().setFromObject(source);
    const size = bounds.getSize(new THREE.Vector3());
    const length = Math.max(size.x, size.z, 0.01);
    const model = source.clone(true);
    model.scale.setScalar(4.4 / length);
    model.rotation.y = spec.rotation;
    model.position.set(spec.x, -bounds.min.y * model.scale.y, spec.z);
    model.traverse(object => {
      if (object.isMesh) {
        object.castShadow = false;
        object.receiveShadow = true;
      }
    });
    scene.add(model);
    vehicles.push({ group: model, speed: 0, name: spec.name });
    carsLoaded++;
  }

  return { loadedBuildingIndices, carsLoaded, vehicles };
}
