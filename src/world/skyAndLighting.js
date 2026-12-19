import * as THREE from 'three';

/**
 * Crée l'ambiance crépusculaire de Mulhouse (dôme céleste dégradé,
 * lumière rasante chaude, hémisphérique et brume légère).
 */
export function createTwilightAtmosphere(scene, { isMobile = false } = {}) {
  const disposables = [];

  // Brume crépusculaire douce
  scene.fog = new THREE.FogExp2(0x2d2246, 0.0042);

  // Dôme céleste procédural (zénith bleu nuit -> violet -> horizon orangé)
  const skyGeo = new THREE.SphereGeometry(280, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x141534) },
      midColor: { value: new THREE.Color(0x4b2f63) },
      horizonColor: { value: new THREE.Color(0xe57c4b) },
      sunDir: { value: new THREE.Vector3(-0.65, 0.16, -0.74).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.24, 0.82, h));
        float sunAmt = max(dot(normalize(vWorldDir), sunDir), 0.0);
        col += vec3(1.0, 0.72, 0.42) * pow(sunAmt, 24.0) * 0.65;
        col += vec3(1.0, 0.88, 0.65) * pow(sunAmt, 160.0) * 0.8;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.frustumCulled = false;
  scene.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // Lumière hémisphérique (ciel violet / sol pavé chaud)
  const hemiLight = new THREE.HemisphereLight(0x8c7ab8, 0x4b352e, 0.9);
  scene.add(hemiLight);

  // Lumière directionnelle rasante du coucher de soleil
  const sunLight = new THREE.DirectionalLight(0xffb074, 1.95);
  sunLight.position.set(-75, 42, -82);
  sunLight.castShadow = true;
  const shadowSize = isMobile ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 260;
  const d = 95;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Lumière d'appoint douce côté Place de la Réunion
  const fillLight = new THREE.DirectionalLight(0x7c93ff, 0.45);
  fillLight.position.set(60, 35, 70);
  scene.add(fillLight);

  return {
    skyDome,
    sunLight,
    dispose() {
      scene.remove(skyDome, hemiLight, sunLight, fillLight);
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
