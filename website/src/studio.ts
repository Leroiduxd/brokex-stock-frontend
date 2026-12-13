import {
  WebGLRenderer,
  PCFShadowMap,
  Scene,
  OrthographicCamera,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PMREMGenerator,
  ACESFilmicToneMapping,
  MeshPhysicalMaterial,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export async function createStudio(
  canvas: HTMLCanvasElement,
  models: string[],
  shadowSize = 1024,
) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) throw Error("No WebGL 2 context");
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const objects = await Promise.all(
    models.map(
      async (name) => (await loader.loadAsync("/art/" + name + ".glb")).scene,
    ),
  );
  const renderer = new WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(2, Math.max(1.5, window.devicePixelRatio)));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new OrthographicCamera(-4, 4, 4, -4, 0.1, 65);
  camera.position.set(0, 4.2, 12);
  camera.lookAt(0, 0, 0);
  const studio = new RoomEnvironment();
  const baker = new PMREMGenerator(renderer);
  const reflections = baker.fromScene(studio, 0.04);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.42;
  studio.dispose();
  baker.dispose();
  const key = new DirectionalLight(0xffeed9, 2.14);
  key.position.set(-5, 7, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.normalBias = 0.012;
  key.shadow.bias = -0.0002;
  key.shadow.radius = 3;
  Object.assign(key.shadow.camera, {
    left: -4,
    right: 4,
    top: 4,
    bottom: -4,
    near: 1,
    far: 16,
  });
  key.shadow.camera.updateProjectionMatrix();
  const rim = new DirectionalLight(0x9acfff, 2.87);
  rim.position.set(4, 4, -4);
  scene.add(
    ...objects,
    key,
    rim,
    new HemisphereLight(0xdcecff, 0x8498cc, 0.86),
  );
  const materials = new Map<MeshPhysicalMaterial, MeshStandardMaterial>();
  scene.traverse((obj) => {
    if (!(obj instanceof Mesh)) return;
    obj.castShadow = obj.receiveShadow = true;
    const source = obj.material;
    if (!materials.has(source))
      materials.set(
        source,
        new MeshStandardMaterial({
          name: source.name,
          color: source.color,
          metalness: source.metalness,
          roughness: Math.max(0.21, source.roughness),
        }),
      );
    obj.material = materials.get(source)!;
  });
  return {
    renderer,
    key,
    rim,
    scene,
    camera,
    objects,
    dispose() {
      scene.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose();
      });
      materials.forEach((value, k) => {
        k.dispose();
        value.dispose();
      });
      reflections.dispose();
      key.shadow.dispose();
      renderer.dispose();
    },
  };
}
