import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  JournalistDossier,
  LightPreset,
  StageViewMode,
} from '../data/dossiers';
import { computeBookPageCurl } from '../lib/pressbook';
import {
  createContactShadowTexture,
  createCoverTexture,
  createInnerPageTexture,
  createLinenBumpTexture,
  createPaperEdgeTexture,
  createSpineTexture,
} from '../scene/bookTextures';

interface BookStage3DProps {
  dossiers: JournalistDossier[];
  filteredIds: string[];
  selectedId: string;
  viewMode: StageViewMode;
  lightPreset: LightPreset;
  reducedMotion: boolean;
  pageTurnNonce: number;
  onSelectFromShelf: (id: string) => void;
  onOpenSelected: () => void;
}

interface BookRuntimeData {
  id: string;
  index: number;
  frontPivot: THREE.Group;
  flipPivot: THREE.Group;
  flipMesh: THREE.Mesh;
  flipGeom: THREE.PlaneGeometry;
  flipBasePositions: Float32Array;
  hingeAngle: number;
  targetPos: THREE.Vector3;
  targetRot: THREE.Euler;
  targetScale: number;
  flipActive: boolean;
  flipProgress: number;
}

const LIGHT_CONFIGS: Record<
  LightPreset,
  {
    keyColor: number;
    keyIntensity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    rimColor: number;
    rimIntensity: number;
    exposure: number;
  }
> = {
  daylight: {
    keyColor: 0xfff7ea,
    keyIntensity: 1.95,
    hemiSky: 0xdbe6f5,
    hemiGround: 0x332b22,
    hemiIntensity: 0.72,
    rimColor: 0xe8d5b7,
    rimIntensity: 0.85,
    exposure: 1.12,
  },
  warm: {
    keyColor: 0xffd7a1,
    keyIntensity: 2.1,
    hemiSky: 0xefd8be,
    hemiGround: 0x261d15,
    hemiIntensity: 0.62,
    rimColor: 0xf4c97a,
    rimIntensity: 0.95,
    exposure: 1.05,
  },
  dusk: {
    keyColor: 0xc8d4ee,
    keyIntensity: 1.55,
    hemiSky: 0x7f8ca8,
    hemiGround: 0x1b1714,
    hemiIntensity: 0.54,
    rimColor: 0xd4b57e,
    rimIntensity: 0.92,
    exposure: 0.94,
  },
};

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

// Reusable scratch math objects outside render loop (zero per-frame GC)
const _scratchKeyColor = new THREE.Color();
const _scratchSkyColor = new THREE.Color();
const _scratchGroundColor = new THREE.Color();
const _scratchRimColor = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();

export function BookStage3D({
  dossiers,
  filteredIds,
  selectedId,
  viewMode,
  lightPreset,
  reducedMotion,
  pageTurnNonce,
  onSelectFromShelf,
  onOpenSelected,
}: BookStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const propsRef = useRef({
    filteredIds,
    selectedId,
    viewMode,
    lightPreset,
    reducedMotion,
    onSelectFromShelf,
    onOpenSelected,
  });

  propsRef.current = {
    filteredIds,
    selectedId,
    viewMode,
    lightPreset,
    reducedMotion,
    onSelectFromShelf,
    onOpenSelected,
  };

  const triggerRenderRef = useRef<() => void>(() => {});
  const triggerFlipRef = useRef<() => void>(() => {});

  useEffect(() => {
    triggerRenderRef.current();
  }, [filteredIds, selectedId, viewMode, lightPreset, reducedMotion]);

  useEffect(() => {
    if (pageTurnNonce > 0) {
      triggerFlipRef.current();
    }
  }, [pageTurnNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHT_CONFIGS[propsRef.current.lightPreset].exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'pan-y';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.dataset.testid = 'book-stage-canvas';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 50);
    camera.position.set(0, 0.06, 2.55);

    // Procedural RoomEnvironment for crisp metallic foil & cloth sheen
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // 3-point warm/cool studio lighting rig
    const initialLight = LIGHT_CONFIGS[propsRef.current.lightPreset];
    const keyLight = new THREE.DirectionalLight(
      initialLight.keyColor,
      initialLight.keyIntensity,
    );
    keyLight.position.set(2.4, 2.9, 3.1);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(
      initialLight.hemiSky,
      initialLight.hemiGround,
      initialLight.hemiIntensity,
    );
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(
      initialLight.rimColor,
      initialLight.rimIntensity,
    );
    rimLight.position.set(-2.2, 1.8, -2.6);
    scene.add(rimLight);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const linenBumpTex = createLinenBumpTexture();
    const paperEdgeTex = createPaperEdgeTexture(maxAnisotropy);
    const contactShadowTex = createContactShadowTexture();

    const disposables: Array<{ dispose: () => void }> = [
      envTarget,
      linenBumpTex,
      paperEdgeTex,
      contactShadowTex,
    ];

    const sharedPaperMat = new THREE.MeshStandardMaterial({
      map: paperEdgeTex,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0,
    });
    const sharedGoldBandMat = new THREE.MeshStandardMaterial({
      color: 0xd9be8a,
      roughness: 0.28,
      metalness: 0.78,
    });
    const sharedShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    disposables.push(sharedPaperMat, sharedGoldBandMat, sharedShadowMat);

    const bookGroups: THREE.Group[] = [];
    const hitTargets: THREE.Object3D[] = [];
    const bookW = 0.72;
    const bookH = 1.04;
    const boardT = 0.014;

    dossiers.forEach((item, idx) => {
      const group = new THREE.Group();
      const t = item.thickness;

      const coverTex = createCoverTexture(item, maxAnisotropy);
      const spineTex = createSpineTexture(item, maxAnisotropy);
      const leftTex = createInnerPageTexture(item, 'left', maxAnisotropy);
      const rightTex = createInnerPageTexture(item, 'right', maxAnisotropy);
      disposables.push(coverTex, spineTex, leftTex, rightTex);

      const coverMat = new THREE.MeshStandardMaterial({
        map: coverTex,
        bumpMap: linenBumpTex,
        bumpScale: 0.004,
        color: 0xffffff,
        roughness: 0.62,
        metalness: 0.14,
      });
      const clothMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(item.theme.coverBg),
        bumpMap: linenBumpTex,
        bumpScale: 0.003,
        roughness: 0.84,
        metalness: 0.06,
      });
      const spineMat = new THREE.MeshStandardMaterial({
        map: spineTex,
        bumpMap: linenBumpTex,
        bumpScale: 0.004,
        color: 0xffffff,
        roughness: 0.68,
        metalness: 0.16,
      });
      const leftPageMat = new THREE.MeshStandardMaterial({
        map: leftTex,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const rightPageMat = new THREE.MeshStandardMaterial({
        map: rightTex,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const ribbonMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(item.theme.foil),
        roughness: 0.48,
        metalness: 0.25,
        side: THREE.DoubleSide,
      });
      disposables.push(
        coverMat,
        clothMat,
        spineMat,
        leftPageMat,
        rightPageMat,
        ribbonMat,
      );

      // 1. Spine
      const spineGeom = new THREE.BoxGeometry(boardT * 1.15, bookH, t);
      const spineMesh = new THREE.Mesh(spineGeom, [
        clothMat,
        spineMat,
        clothMat,
        clothMat,
        clothMat,
        clothMat,
      ]);
      spineMesh.position.set(-bookW / 2, 0, 0);
      group.add(spineMesh);
      disposables.push(spineGeom);

      // 2. Decorative gilt head & tail endbands along top/bottom spine
      const bandGeom = new THREE.BoxGeometry(boardT * 1.3, 0.018, t - 0.012);
      const headBand = new THREE.Mesh(bandGeom, sharedGoldBandMat);
      headBand.position.set(-bookW / 2 + 0.003, bookH / 2 - 0.012, 0);
      const tailBand = new THREE.Mesh(bandGeom, sharedGoldBandMat);
      tailBand.position.set(-bookW / 2 + 0.003, -bookH / 2 + 0.012, 0);
      group.add(headBand, tailBand);
      disposables.push(bandGeom);

      // 3. Back hardcover board
      const backGeom = new THREE.BoxGeometry(bookW, bookH, boardT);
      const backMesh = new THREE.Mesh(backGeom, clothMat);
      backMesh.position.set(0, 0, -t / 2 + boardT / 2);
      group.add(backMesh);
      disposables.push(backGeom);

      // 4. Inner archival paper block (inset with realistic board overhang)
      const blockGeom = new THREE.BoxGeometry(
        bookW - 0.028,
        bookH - 0.032,
        t - boardT * 2,
      );
      const pageBlock = new THREE.Mesh(blockGeom, sharedPaperMat);
      pageBlock.position.set(0.006, 0, 0);
      group.add(pageBlock);
      disposables.push(blockGeom);

      // 5. Ribbon bookmark tab peeking subtly beneath bottom fore-edge
      const ribbonGeom = new THREE.PlaneGeometry(0.022, 0.095);
      const ribbonMesh = new THREE.Mesh(ribbonGeom, ribbonMat);
      ribbonMesh.position.set(0.08, -bookH / 2 - 0.022, 0.002);
      ribbonMesh.rotation.z = 0.06;
      group.add(ribbonMesh);
      disposables.push(ribbonGeom);

      // 6. Right inner spread page sitting on the paper block
      const pagePlaneGeom = new THREE.PlaneGeometry(bookW - 0.042, bookH - 0.042);
      const rightPagePlane = new THREE.Mesh(pagePlaneGeom, rightPageMat);
      rightPagePlane.position.set(0.008, 0, t / 2 - boardT + 0.002);
      group.add(rightPagePlane);
      disposables.push(pagePlaneGeom);

      // 7. Hinged Front Board pivoted at spine edge
      const frontPivot = new THREE.Group();
      frontPivot.position.set(-bookW / 2, 0, t / 2 - boardT / 2);

      const frontGeom = new THREE.BoxGeometry(bookW, bookH, boardT);
      const frontMesh = new THREE.Mesh(frontGeom, [
        clothMat,
        clothMat,
        clothMat,
        clothMat,
        coverMat,
        clothMat,
      ]);
      frontMesh.position.set(bookW / 2, 0, 0);
      frontPivot.add(frontMesh);
      disposables.push(frontGeom);

      // Left inner spread page mounted on the inside of the front cover
      const leftPagePlane = new THREE.Mesh(pagePlaneGeom, leftPageMat);
      leftPagePlane.rotation.y = Math.PI;
      leftPagePlane.position.set(bookW / 2, 0, -boardT / 2 - 0.002);
      frontPivot.add(leftPagePlane);

      group.add(frontPivot);

      // 8. Segmented turning page mesh (32 columns along binding axis)
      const flipPivot = new THREE.Group();
      flipPivot.position.set(-bookW / 2 + 0.016, 0, t / 2 - boardT + 0.005);
      const flipGeom = new THREE.PlaneGeometry(bookW - 0.044, bookH - 0.044, 32, 1);
      flipGeom.translate((bookW - 0.044) / 2, 0, 0);
      const flipMat = new THREE.MeshStandardMaterial({
        color: 0xf5f1e7,
        roughness: 0.9,
        side: THREE.DoubleSide,
      });
      const flipMesh = new THREE.Mesh(flipGeom, flipMat);
      flipMesh.visible = false;
      flipPivot.add(flipMesh);
      group.add(flipPivot);
      disposables.push(flipGeom, flipMat);

      // 9. Grounded radial contact shadow beneath the book
      const shadowGeom = new THREE.CircleGeometry(0.58, 28);
      const shadowMesh = new THREE.Mesh(shadowGeom, sharedShadowMat);
      shadowMesh.rotation.x = -Math.PI / 2;
      shadowMesh.position.set(0, -bookH / 2 - 0.055, 0);
      group.add(shadowMesh);
      disposables.push(shadowGeom);

      const isInitiallySelected = item.id === propsRef.current.selectedId;
      group.position.set(isInitiallySelected ? 0 : 2.5, 0, 0);
      group.rotation.set(0.03, isInitiallySelected ? -0.26 : 1.15, 0);

      const data: BookRuntimeData = {
        id: item.id,
        index: idx,
        frontPivot,
        flipPivot,
        flipMesh,
        flipGeom,
        flipBasePositions: Float32Array.from(flipGeom.attributes.position.array),
        hingeAngle: 0,
        targetPos: group.position.clone(),
        targetRot: group.rotation.clone(),
        targetScale: 1,
        flipActive: false,
        flipProgress: 0,
      };
      group.userData = data;
      spineMesh.userData.bookId = item.id;
      frontMesh.userData.bookId = item.id;
      hitTargets.push(spineMesh, frontMesh);

      scene.add(group);
      bookGroups.push(group);
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Interactive state kept outside React for zero-jank damping
    let hoveredId: string | null = null;
    let pointerOffsetX = 0;
    let pointerOffsetY = 0;
    let shelfPan = 0;
    let targetShelfPan = 0;
    let isDraggingShelf = false;
    let dragStartX = 0;
    let dragMoved = false;

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastTimestamp = performance.now();

    function syncCameraSize() {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = w < 640 ? 3.15 : w < 1024 ? 2.85 : 2.48;
      camera.updateProjectionMatrix();
    }

    function computeTargets() {
      const { filteredIds: activeFilteredIds, selectedId: activeId, viewMode: mode } =
        propsRef.current;
      const filteredSet = new Set(activeFilteredIds);
      const visibleBooks = bookGroups.filter((g) =>
        filteredSet.has((g.userData as BookRuntimeData).id),
      );
      const spacing = 0.21;
      const totalWidth = Math.max(0, (visibleBooks.length - 1) * spacing);
      const maxPan = totalWidth * 0.55;
      targetShelfPan = Math.max(-maxPan, Math.min(maxPan, targetShelfPan));

      const selectedIdx = dossiers.findIndex((x) => x.id === activeId);

      bookGroups.forEach((group) => {
        const d = group.userData as BookRuntimeData;
        const isSelected = d.id === activeId;

        if (mode === 'shelf') {
          const visIndex = visibleBooks.indexOf(group);
          if (visIndex === -1) {
            d.targetPos.set(0, -3.4, -2);
            d.targetScale = 0.01;
          } else {
            const x =
              (visIndex - (visibleBooks.length - 1) / 2) * spacing + shelfPan;
            const isHovered = d.id === hoveredId;
            d.targetPos.set(
              x,
              isHovered ? 0.05 : -0.02,
              isHovered ? 0.16 : isSelected ? 0.08 : 0,
            );
            // Present realistic spine forward on shelf
            d.targetRot.set(0, Math.PI / 2 - 0.06, 0);
            d.targetScale = 0.85;
          }
        } else if (mode === 'reader') {
          if (isSelected) {
            // Shift slightly right so the opened two-page hardcover sits centered
            d.targetPos.set(0.34, 0, 0.34);
            d.targetRot.set(0.06, 0, 0);
            d.targetScale = 1.04;
          } else {
            const dir = d.index < selectedIdx ? -1 : 1;
            d.targetPos.set(dir * 2.5, 0, -0.5);
            d.targetRot.set(0, dir * 1.2, 0);
            d.targetScale = 0.9;
          }
        } else {
          // Featured editorial showcase pose
          if (isSelected) {
            d.targetPos.set(0, 0.02, 0.14);
            d.targetRot.set(0.04, -0.28, 0);
            d.targetScale = 1.04;
          } else {
            const dir = d.index < selectedIdx ? -1 : 1;
            d.targetPos.set(dir * 2.5, 0, -0.45);
            d.targetRot.set(0, dir * 1.2, 0);
            d.targetScale = 0.9;
          }
        }
      });
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stepAndRender(now: number): boolean {
      const maxDt = isSoftwareGl ? 0.16 : 0.05;
      const rawDt = Math.min(maxDt, Math.max(0.004, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      const {
        selectedId: activeId,
        viewMode: mode,
        lightPreset: presetKey,
        reducedMotion: reduced,
      } = propsRef.current;

      const lambda = reduced ? 60 : isSoftwareGl ? 16 : 9.5;
      let stillMoving = false;

      const nextPan = THREE.MathUtils.damp(shelfPan, targetShelfPan, lambda, rawDt);
      if (Math.abs(nextPan - targetShelfPan) > 0.001) stillMoving = true;
      shelfPan = reduced ? targetShelfPan : nextPan;

      computeTargets();

      // Interpolate studio lighting preset smoothly
      const targetL = LIGHT_CONFIGS[presetKey];
      _scratchKeyColor.setHex(targetL.keyColor);
      _scratchSkyColor.setHex(targetL.hemiSky);
      _scratchGroundColor.setHex(targetL.hemiGround);
      _scratchRimColor.setHex(targetL.rimColor);

      const lightAlpha = reduced ? 1 : 1 - Math.exp(-6 * rawDt);
      keyLight.color.lerp(_scratchKeyColor, lightAlpha);
      keyLight.intensity = THREE.MathUtils.damp(
        keyLight.intensity,
        targetL.keyIntensity,
        6,
        rawDt,
      );
      hemiLight.color.lerp(_scratchSkyColor, lightAlpha);
      hemiLight.groundColor.lerp(_scratchGroundColor, lightAlpha);
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        targetL.hemiIntensity,
        6,
        rawDt,
      );
      rimLight.color.lerp(_scratchRimColor, lightAlpha);
      rimLight.intensity = THREE.MathUtils.damp(
        rimLight.intensity,
        targetL.rimIntensity,
        6,
        rawDt,
      );
      const nextExp = THREE.MathUtils.damp(
        renderer.toneMappingExposure,
        targetL.exposure,
        6,
        rawDt,
      );
      if (Math.abs(nextExp - targetL.exposure) > 0.003) stillMoving = true;
      renderer.toneMappingExposure = reduced ? targetL.exposure : nextExp;

      bookGroups.forEach((group) => {
        const d = group.userData as BookRuntimeData;
        const isSelected = d.id === activeId;

        if (reduced) {
          group.position.copy(d.targetPos);
        } else {
          group.position.x = THREE.MathUtils.damp(
            group.position.x,
            d.targetPos.x,
            lambda,
            rawDt,
          );
          group.position.y = THREE.MathUtils.damp(
            group.position.y,
            d.targetPos.y,
            lambda,
            rawDt,
          );
          group.position.z = THREE.MathUtils.damp(
            group.position.z,
            d.targetPos.z,
            lambda,
            rawDt,
          );
        }

        if (group.position.distanceToSquared(d.targetPos) > 0.0001) {
          stillMoving = true;
        }

        const rx =
          d.targetRot.x +
          (mode === 'featured' && isSelected && !reduced ? -pointerOffsetY : 0);
        const ry =
          d.targetRot.y +
          (mode === 'featured' && isSelected && !reduced ? pointerOffsetX : 0);

        if (reduced) {
          group.rotation.x = rx;
          group.rotation.y = ry;
        } else {
          group.rotation.x = THREE.MathUtils.damp(group.rotation.x, rx, lambda, rawDt);
          group.rotation.y = THREE.MathUtils.damp(group.rotation.y, ry, lambda, rawDt);
        }

        if (
          Math.abs(group.rotation.x - rx) > 0.002 ||
          Math.abs(group.rotation.y - ry) > 0.002
        ) {
          stillMoving = true;
        }

        const nextScale = reduced
          ? d.targetScale
          : THREE.MathUtils.damp(group.scale.x, d.targetScale, lambda, rawDt);
        group.scale.set(nextScale, nextScale, nextScale);
        if (Math.abs(nextScale - d.targetScale) > 0.002) stillMoving = true;

        // Hinged front board opens ~170 degrees when in reader mode
        const targetHinge = mode === 'reader' && isSelected ? -Math.PI * 0.94 : 0;
        const hingeLambda = targetHinge === 0 ? lambda * 1.5 : lambda * 0.85;
        const nextHinge = reduced
          ? targetHinge
          : THREE.MathUtils.damp(d.hingeAngle, targetHinge, hingeLambda, rawDt);
        d.hingeAngle = nextHinge;
        d.frontPivot.rotation.y = nextHinge;
        if (Math.abs(nextHinge - targetHinge) > 0.004) stillMoving = true;

        // Ensure turning page mesh is strictly hidden whenever not in reader mode
        if (mode !== 'reader' && (d.flipActive || d.flipMesh.visible)) {
          d.flipActive = false;
          d.flipProgress = 0;
          d.flipMesh.visible = false;
          d.flipPivot.rotation.y = 0;
        }

        // Segmented page-turn curl deformation
        if (d.flipActive && mode === 'reader') {
          stillMoving = true;
          d.flipProgress += reduced ? 1 : rawDt * 2.4;
          const t = Math.min(1, d.flipProgress);
          d.flipPivot.rotation.y = -Math.PI * t;

          const posAttr = d.flipGeom.attributes.position;
          const base = d.flipBasePositions;
          const width = bookW - 0.044;
          for (let i = 0; i < posAttr.count; i++) {
            const bx = base[i * 3];
            const bz = base[i * 3 + 2];
            const curl = computeBookPageCurl(bx, width, t, 0.09);
            posAttr.setZ(i, bz + curl);
          }
          posAttr.needsUpdate = true;
          d.flipGeom.computeVertexNormals();

          if (t >= 1) {
            d.flipActive = false;
            d.flipMesh.visible = false;
          }
        }
      });

      renderer.render(scene, camera);
      return stillMoving;
    }

    function requestRender() {
      if (disposed || document.hidden) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const keepAnimating = stepAndRender(now);
        const done = () => {
          if (disposed) return;
          renderBusy = false;
          if (renderDirty || keepAnimating) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    triggerRenderRef.current = () => {
      lastTimestamp = performance.now();
      requestRender();
    };

    triggerFlipRef.current = () => {
      const target = bookGroups.find(
        (b) => (b.userData as BookRuntimeData).id === propsRef.current.selectedId,
      );
      if (!target || propsRef.current.reducedMotion) return;
      const d = target.userData as BookRuntimeData;
      d.flipActive = true;
      d.flipProgress = 0;
      d.flipMesh.visible = true;
      lastTimestamp = performance.now();
      requestRender();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (!propsRef.current.reducedMotion && propsRef.current.viewMode === 'featured') {
        pointerOffsetX = _pointer.x * 0.075;
        pointerOffsetY = _pointer.y * 0.04;
        requestRender();
      }

      if (isDraggingShelf && propsRef.current.viewMode === 'shelf') {
        const dx = e.clientX - dragStartX;
        if (Math.abs(dx) > 6) dragMoved = true;
        targetShelfPan += dx * 0.0045;
        dragStartX = e.clientX;
        requestRender();
      }

      if (propsRef.current.viewMode === 'shelf' || propsRef.current.viewMode === 'featured') {
        _raycaster.setFromCamera(_pointer, camera);
        const hits = _raycaster.intersectObjects(hitTargets, false);
        const hitId = hits.length > 0 ? (hits[0].object.userData.bookId as string) : null;
        if (hitId !== hoveredId) {
          hoveredId = hitId;
          requestRender();
        }
        canvas.style.cursor = hitId
          ? 'pointer'
          : propsRef.current.viewMode === 'shelf'
            ? isDraggingShelf
              ? 'grabbing'
              : 'grab'
            : 'default';
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (propsRef.current.viewMode === 'shelf') {
        isDraggingShelf = true;
        dragMoved = false;
        dragStartX = e.clientX;
      }
    };

    const onPointerUp = () => {
      isDraggingShelf = false;
    };

    const onPointerLeave = () => {
      pointerOffsetX = 0;
      pointerOffsetY = 0;
      hoveredId = null;
      requestRender();
    };

    const onClick = (e: MouseEvent) => {
      if (dragMoved) return;
      const rect = canvas.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(hitTargets, false);
      if (hits.length === 0) return;

      const bookId = hits[0].object.userData.bookId as string | undefined;
      if (!bookId) return;

      if (propsRef.current.viewMode === 'shelf') {
        propsRef.current.onSelectFromShelf(bookId);
      } else if (
        propsRef.current.viewMode === 'featured' &&
        bookId === propsRef.current.selectedId
      ) {
        propsRef.current.onOpenSelected();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (propsRef.current.viewMode === 'shelf') {
        e.preventDefault();
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        targetShelfPan -= delta * 0.0022;
        requestRender();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };

    const onResize = () => {
      syncCameraSize();
      requestRender();
    };

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTimestamp = performance.now();
        requestRender();
      }
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('webglcontextlost', onContextLost);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibilityChange);

    const resizeObserver = new ResizeObserver(() => {
      syncCameraSize();
      requestRender();
    });
    resizeObserver.observe(container);

    syncCameraSize();
    computeTargets();
    // Snap initial pose on first paint so there's no fly-in flash
    bookGroups.forEach((group) => {
      const d = group.userData as BookRuntimeData;
      group.position.copy(d.targetPos);
      group.rotation.copy(d.targetRot);
      group.scale.set(d.targetScale, d.targetScale, d.targetScale);
    });
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [dossiers]);

  const activeDossier =
    dossiers.find((d) => d.id === selectedId) || dossiers[0];

  return (
    <div
      className="relative w-full h-full"
      data-testid="book-stage-root"
      data-view={viewMode}
      data-selected-id={selectedId}
      data-light={lightPreset}
    >
      {/* Dedicated isolated WebGL canvas mount */}
      <div
        ref={mountRef}
        className={`w-full h-full ${webglUnavailable ? 'hidden' : 'block'}`}
      />

      {/* Accessible 2D Tactile Poster Fallback when WebGL is unavailable */}
      {webglUnavailable && activeDossier && (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <button
            type="button"
            onClick={onOpenSelected}
            className="group relative w-64 aspect-[0.7] rounded-[2px] p-6 text-left flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1.5 border border-[#C9B8A0]/35 shadow-2xl cursor-pointer"
            style={{
              backgroundColor: activeDossier.theme.coverBg,
              color: activeDossier.theme.coverFg,
            }}
            aria-label={`Buka buku dossier ${activeDossier.name}`}
          >
            <div>
              <p
                className="font-mono-ui text-[11px] tracking-widest uppercase"
                style={{ color: activeDossier.theme.foil }}
              >
                {activeDossier.code} · {activeDossier.ph}
              </p>
              <p className="font-mono-ui text-[10px] tracking-wider uppercase opacity-75 mt-1">
                {activeDossier.desk}
              </p>
            </div>
            <div>
              <p className="font-display italic text-3xl leading-tight">
                {activeDossier.name}
              </p>
              <p className="text-xs opacity-80 mt-2">{activeDossier.role}</p>
            </div>
            <div
              className="pt-3 border-t font-mono-ui text-[10px] tracking-wider uppercase flex justify-between"
              style={{ borderColor: `${activeDossier.theme.foil}66` }}
            >
              <span>{activeDossier.city}</span>
              <span>{activeDossier.coverage.length} Liputan</span>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
