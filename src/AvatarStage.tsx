import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { AvatarGaze, AvatarPose, BehaviorSignal, LipCue } from "./types";

const AVATAR_SOURCES = [
  {
    label: "RPM人物",
    url: "/models/interviewer-avatar.glb",
    kind: "rpm"
  }
] as const;

const AVATAR_TEST_PRESETS = [
  { label: "默认", behavior: "neutral_listen", intensity: 0.55, gaze: "direct", pose: "neutral" },
  { label: "倾听", behavior: "attentive", intensity: 0.58, gaze: "direct", pose: "neutral" },
  { label: "发问", behavior: "polite_ask", intensity: 0.72, gaze: "direct", pose: "neutral" },
  { label: "怀疑", behavior: "skeptical", intensity: 0.88, gaze: "direct", pose: "lean_in" },
  { label: "严肃前倾", behavior: "serious_followup", intensity: 0.96, gaze: "direct", pose: "lean_in" },
  { label: "鼓励后仰", behavior: "encourage", intensity: 0.82, gaze: "direct", pose: "lean_back" },
  { label: "温和微笑", behavior: "warm_smile", intensity: 0.72, gaze: "direct", pose: "lean_back" },
  { label: "纠偏", behavior: "firm_stop", intensity: 0.9, gaze: "direct", pose: "lean_in" },
  { label: "低头思考", behavior: "thinking", intensity: 0.72, gaze: "down", pose: "neutral" },
  { label: "审阅代码", behavior: "polite_ask", intensity: 0.72, gaze: "review", pose: "lean_in" }
] satisfies Array<{ label: string; behavior: BehaviorSignal; intensity: number; gaze: AvatarGaze; pose: AvatarPose }>;

interface AvatarStageProps {
  behavior: BehaviorSignal;
  intensity: number;
  gaze: AvatarGaze;
  pose: AvatarPose;
  lipCue: LipCue;
  active: boolean;
}

interface MorphMesh {
  mesh: THREE.Mesh;
  dictionary: Record<string, number>;
  influences: number[];
}

interface RigBone {
  object: THREE.Object3D;
  baseRotation: THREE.Euler;
  basePosition: THREE.Vector3;
}

interface RigBones {
  head?: RigBone;
  neck?: RigBone;
  spine?: RigBone;
  spine1?: RigBone;
  spine2?: RigBone;
  leftEye?: RigBone;
  rightEye?: RigBone;
}

interface AvatarRig {
  root: THREE.Group;
  morphMeshes: MorphMesh[];
  bones: RigBones;
  mixer?: THREE.AnimationMixer;
  fallback?: FallbackRig;
  gestures?: GestureRig;
}

interface FallbackRig {
  head: THREE.Mesh;
  mouth: THREE.Mesh;
  browLeft: THREE.Mesh;
  browRight: THREE.Mesh;
  eyeLeft: THREE.Mesh;
  eyeRight: THREE.Mesh;
}

interface GestureRig {
  group: THREE.Group;
  leftHand: THREE.Mesh;
  rightHand: THREE.Mesh;
  leftSleeve: THREE.Mesh;
  rightSleeve: THREE.Mesh;
}

interface LatestState {
  behavior: BehaviorSignal;
  intensity: number;
  gaze: AvatarGaze;
  pose: AvatarPose;
  lipCue: LipCue;
  speechStartedAt: number;
  active: boolean;
}

export function AvatarStage({ behavior, intensity, gaze, pose, lipCue, active }: AvatarStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [assetState, setAssetState] = useState<"loading" | "loaded" | "local" | "fallback">("loading");
  const [preview, setPreview] = useState<(typeof AVATAR_TEST_PRESETS)[number] | null>(null);
  const showTestPanel =
    typeof window !== "undefined" && new URLSearchParams(window.location.search).has("avatarTest");
  const effectiveBehavior = preview?.behavior ?? behavior;
  const effectiveIntensity = preview?.intensity ?? intensity;
  const effectiveGaze = preview?.gaze ?? gaze;
  const effectivePose = preview?.pose ?? pose;
  const effectiveActive = active || Boolean(preview);
  const latestRef = useRef<LatestState>({
    behavior: effectiveBehavior,
    intensity: effectiveIntensity,
    gaze: effectiveGaze,
    pose: effectivePose,
    lipCue,
    speechStartedAt: performance.now(),
    active: effectiveActive
  });

  useEffect(() => {
    latestRef.current.behavior = effectiveBehavior;
    latestRef.current.intensity = effectiveIntensity;
    latestRef.current.gaze = effectiveGaze;
    latestRef.current.pose = effectivePose;
    latestRef.current.active = effectiveActive;
  }, [effectiveBehavior, effectiveIntensity, effectiveGaze, effectivePose, effectiveActive]);

  useEffect(() => {
    latestRef.current.lipCue = lipCue;
    latestRef.current.speechStartedAt = performance.now();
  }, [lipCue]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#edf0eb");

    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
    camera.position.set(0, 0.82, 6.65);
    camera.lookAt(0, 0.72, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight("#ffffff", "#a8b5ad", 1.8));

    const key = new THREE.DirectionalLight("#fff8ed", 2.4);
    key.position.set(3.2, 4.2, 4.5);
    key.castShadow = true;
    scene.add(key);

    const fill = new THREE.DirectionalLight("#cfe5dc", 1.1);
    fill.position.set(-3, 2, 2);
    scene.add(fill);

    const rim = new THREE.DirectionalLight("#ffffff", 1.2);
    rim.position.set(0, 2.5, -3.5);
    scene.add(rim);

    scene.add(createStudioBackdrop());
    scene.add(createInterviewDesk());

    const rig: AvatarRig = {
      root: new THREE.Group(),
      morphMeshes: [],
      bones: {}
    };
    scene.add(rig.root);
    rig.gestures = createGestureRig(rig.root);

    let disposed = false;
    const loader = new GLTFLoader();
    loader.setCrossOrigin("anonymous");
    const loadSource = (index: number) => {
      const source = AVATAR_SOURCES[index];
      if (!source) {
        rig.fallback = createFallbackRig(rig.root);
        setAssetState("fallback");
        return;
      }
      loader.load(
        source.url,
        (gltf) => {
          if (disposed) {
            return;
          }
          const avatar = gltf.scene;
          prepareLoadedAvatar(avatar, rig, source.kind);
          attachAnimations(gltf.animations, avatar, rig);
          rig.root.add(avatar);
          setAssetState("local");
        },
        undefined,
        () => {
          if (!disposed) {
            loadSource(index + 1);
          }
        }
      );
    };
    loadSource(0);

    const clock = new THREE.Clock();
    let frameId = 0;

    const resize = () => resizeStage(container, renderer, camera);
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    window.addEventListener("resize", resize);

    const render = () => {
      frameId = requestAnimationFrame(render);
      animateRig(rig, latestRef.current, clock.getElapsedTime());
      renderer.render(scene, camera);
    };
    render();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      renderer.dispose();
      container.removeChild(renderer.domElement);
      disposeObject(scene);
    };
  }, []);

  return (
    <div className="avatar-stage" aria-label="三维面试官">
      <div className="avatar-canvas" ref={containerRef} />
      <div className="avatar-crop-mask avatar-crop-left" />
      <div className="avatar-crop-mask avatar-crop-right" />
      <div className="avatar-desk-overlay" aria-hidden="true">
        <div className={`avatar-gesture avatar-gesture-${effectiveBehavior}`}>
          <span className="avatar-hand avatar-hand-left" />
          <span className="avatar-hand avatar-hand-right" />
        </div>
        <div className="avatar-desk-top">
          <span className="avatar-laptop" />
          <span className="avatar-nameplate">INTERVIEWER</span>
          <span className="avatar-notepad" />
          <span className="avatar-pen" />
        </div>
        <div className="avatar-desk-front" />
      </div>
      <div className="avatar-status">
        <span className={`status-dot status-${effectiveBehavior}`} />
        <span>{behaviorLabel(effectiveBehavior)}</span>
        <span className="asset-state">
          {assetState === "loaded" ? "人物GLB" : assetState === "local" ? "人物GLB" : assetState === "loading" ? "加载中" : "备用"}
        </span>
      </div>
      {showTestPanel && (
        <div className="avatar-test-panel">
          {AVATAR_TEST_PRESETS.map((preset) => (
            <button
              className={preview?.label === preset.label ? "avatar-test-active" : ""}
              key={preset.label}
              type="button"
              onClick={() => {
                latestRef.current.speechStartedAt = performance.now();
                setPreview(preset);
              }}
            >
              {preset.label}
            </button>
          ))}
          <button type="button" onClick={() => setPreview(null)}>
            跟随面试
          </button>
        </div>
      )}
    </div>
  );
}

function prepareLoadedAvatar(avatar: THREE.Group, rig: AvatarRig, kind: "rpm") {
  poseInterviewerSkeleton(avatar);
  avatar.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(avatar);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const targetHeight = kind === "rpm" ? 4.48 : 2.85;
  const scale = targetHeight / Math.max(0.1, size.y);
  avatar.scale.setScalar(scale);
  avatar.position.set(-center.x * scale, -center.y * scale - 1.12, -center.z * scale - 0.08);
  avatar.rotation.y = 0;
  rig.bones = captureRigBones(avatar);

  avatar.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) {
      return;
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    if (mesh.material) {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((material) => {
        if ("roughness" in material) {
          material.roughness = Math.max(0.42, Number(material.roughness ?? 0.55));
        }
      });
    }

    if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
      rig.morphMeshes.push({
        mesh,
        dictionary: mesh.morphTargetDictionary,
        influences: mesh.morphTargetInfluences
      });
    }
  });
}

function resizeStage(container: HTMLDivElement, renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera) {
  const width = Math.max(1, container.clientWidth);
  const height = Math.max(1, container.clientHeight);
  const aspect = width / height;
  camera.aspect = aspect;
  camera.fov = aspect > 1.35 ? 21.5 : aspect < 0.74 ? 25 : 23;
  camera.position.set(0, aspect > 1.35 ? 0.86 : 0.82, aspect > 1.35 ? 7.35 : 6.7);
  camera.lookAt(0, aspect > 1.35 ? 0.66 : 0.72, 0);
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, true);
}

function captureRigBones(avatar: THREE.Group): RigBones {
  return {
    head: captureBone(avatar, "Head"),
    neck: captureBone(avatar, "Neck"),
    spine: captureBone(avatar, "Spine"),
    spine1: captureBone(avatar, "Spine1"),
    spine2: captureBone(avatar, "Spine2"),
    leftEye: captureBone(avatar, "LeftEye"),
    rightEye: captureBone(avatar, "RightEye")
  };
}

function captureBone(root: THREE.Group, name: string): RigBone | undefined {
  const object = root.getObjectByName(name);
  if (!object) {
    return undefined;
  }
  return {
    object,
    baseRotation: object.rotation.clone(),
    basePosition: object.position.clone()
  };
}

function poseInterviewerSkeleton(avatar: THREE.Group) {
  const leftArm = avatar.getObjectByName("LeftArm");
  const rightArm = avatar.getObjectByName("RightArm");
  const leftShoulder = avatar.getObjectByName("LeftShoulder");
  const rightShoulder = avatar.getObjectByName("RightShoulder");
  const spine2 = avatar.getObjectByName("Spine2");

  if (leftShoulder) {
    leftShoulder.rotation.z += 0.05;
  }
  if (rightShoulder) {
    rightShoulder.rotation.z += -0.05;
  }
  if (leftArm) {
    collapseArmChain(leftArm);
  }
  if (rightArm) {
    collapseArmChain(rightArm);
  }
  if (spine2) {
    spine2.rotation.x += -0.035;
  }
}

function collapseArmChain(root: THREE.Object3D) {
  root.traverse((child) => {
    if (/Hand|Arm|ForeArm|Shoulder|Thumb|Index|Middle|Ring|Pinky/i.test(child.name)) {
      child.scale.setScalar(0.001);
    }
  });
}

function attachAnimations(clips: THREE.AnimationClip[], avatar: THREE.Group, rig: AvatarRig) {
  if (!clips.length) {
    return;
  }
  const mixer = new THREE.AnimationMixer(avatar);
  const preferred = clips.find((clip) => /idle/i.test(clip.name)) ?? clips[0];
  const action = mixer.clipAction(preferred);
  action.reset().fadeIn(0.2).play();
  rig.mixer = mixer;
}

function createStudioBackdrop(): THREE.Group {
  const group = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 96),
    new THREE.MeshStandardMaterial({ color: "#dfe4dd", roughness: 0.82 })
  );
  floor.position.set(0, -1.92, -0.28);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 3.0),
    new THREE.MeshBasicMaterial({ color: "#f7f8f3", transparent: true, opacity: 0.72 })
  );
  panel.position.set(0, 0.35, -1.35);
  group.add(panel);

  const lineMaterial = new THREE.MeshBasicMaterial({
    color: "#1f796c",
    transparent: true,
    opacity: 0.18
  });
  for (let index = 0; index < 5; index += 1) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.018, 2.6, 0.01), lineMaterial);
    line.position.set(-2 + index * 1, 0.2, -1.25);
    line.rotation.z = -0.16;
    group.add(line);
  }
  return group;
}

function createInterviewDesk(): THREE.Group {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({
    color: "#d9d6cd",
    roughness: 0.72,
    metalness: 0.02
  });
  const edge = new THREE.MeshStandardMaterial({
    color: "#b9b4aa",
    roughness: 0.78
  });
  const darkInset = new THREE.MeshStandardMaterial({
    color: "#363a36",
    roughness: 0.68
  });
  const paperMaterial = new THREE.MeshStandardMaterial({
    color: "#f8f7f1",
    roughness: 0.86
  });

  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.72, 0.18), wood);
  frontPanel.position.set(0, -0.78, 1.16);
  frontPanel.receiveShadow = true;
  frontPanel.castShadow = true;
  group.add(frontPanel);

  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.16, 1.08), wood);
  tabletop.position.set(0, -0.37, 0.96);
  tabletop.receiveShadow = true;
  tabletop.castShadow = true;
  group.add(tabletop);

  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(5.42, 0.08, 0.08), edge);
  frontLip.position.set(0, -0.26, 1.53);
  frontLip.receiveShadow = true;
  frontLip.castShadow = true;
  group.add(frontLip);

  const laptop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.035, 0.54), darkInset);
  laptop.position.set(-1.08, -0.25, 1.22);
  laptop.rotation.y = -0.06;
  laptop.receiveShadow = true;
  laptop.castShadow = true;
  group.add(laptop);

  const notepad = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.018, 0.48), paperMaterial);
  notepad.position.set(1.1, -0.23, 1.25);
  notepad.rotation.y = 0.12;
  notepad.receiveShadow = true;
  notepad.castShadow = true;
  group.add(notepad);

  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 16), darkInset);
  pen.position.set(1.32, -0.195, 1.18);
  pen.rotation.z = Math.PI / 2;
  pen.rotation.y = 0.38;
  pen.castShadow = true;
  group.add(pen);

  const namePlate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18, 0.06), edge);
  namePlate.position.set(0, -0.15, 1.54);
  namePlate.rotation.x = -0.22;
  namePlate.receiveShadow = true;
  namePlate.castShadow = true;
  group.add(namePlate);

  return group;
}

function createGestureRig(root: THREE.Group): GestureRig {
  const group = new THREE.Group();
  group.position.set(0, 0, 0.18);
  root.add(group);

  const sleeveMaterial = new THREE.MeshStandardMaterial({
    color: "#2e3430",
    roughness: 0.72,
    metalness: 0.02
  });
  const skinMaterial = new THREE.MeshStandardMaterial({
    color: "#bd8d6a",
    roughness: 0.58
  });

  const leftSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.58, 12, 20), sleeveMaterial);
  leftSleeve.position.set(-0.58, -0.58, 0.62);
  leftSleeve.rotation.set(1.02, 0.1, -0.92);
  leftSleeve.castShadow = true;
  group.add(leftSleeve);

  const rightSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.58, 12, 20), sleeveMaterial);
  rightSleeve.position.set(0.58, -0.58, 0.62);
  rightSleeve.rotation.set(1.02, -0.1, 0.92);
  rightSleeve.castShadow = true;
  group.add(rightSleeve);

  const leftHand = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.16, 12, 24), skinMaterial);
  leftHand.position.set(-0.39, -0.38, 1.02);
  leftHand.rotation.set(1.35, 0.12, -0.52);
  leftHand.scale.set(1, 0.72, 1.18);
  leftHand.castShadow = true;
  group.add(leftHand);

  const rightHand = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.16, 12, 24), skinMaterial);
  rightHand.position.set(0.39, -0.38, 1.02);
  rightHand.rotation.set(1.35, -0.12, 0.52);
  rightHand.scale.set(1, 0.72, 1.18);
  rightHand.castShadow = true;
  group.add(rightHand);

  return { group, leftHand, rightHand, leftSleeve, rightSleeve };
}

function createFallbackRig(root: THREE.Group): FallbackRig {
  const skin = new THREE.MeshStandardMaterial({ color: "#b88967", roughness: 0.62 });
  const dark = new THREE.MeshStandardMaterial({ color: "#1f211e", roughness: 0.5 });
  const white = new THREE.MeshStandardMaterial({ color: "#fffaf0", roughness: 0.34 });
  const suit = new THREE.MeshStandardMaterial({ color: "#313530", roughness: 0.7 });

  const bust = new THREE.Mesh(new THREE.CapsuleGeometry(0.86, 1.2, 16, 40), suit);
  bust.position.set(0, -1.45, 0);
  bust.scale.set(0.92, 0.65, 0.45);
  bust.rotation.z = Math.PI / 2;
  root.add(bust);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.44, 32), skin);
  neck.position.set(0, -0.86, 0.05);
  root.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 64, 48), skin);
  head.position.set(0, -0.1, 0);
  head.scale.set(0.82, 1.03, 0.78);
  root.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.71, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), dark);
  hair.position.set(0, 0.24, 0.02);
  hair.scale.set(0.86, 0.46, 0.78);
  root.add(hair);

  const eyeLeft = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 12), white);
  eyeLeft.position.set(-0.23, -0.02, 0.54);
  eyeLeft.scale.set(1.4, 0.62, 0.24);
  root.add(eyeLeft);

  const eyeRight = eyeLeft.clone();
  eyeRight.position.x = 0.23;
  root.add(eyeRight);

  const browLeft = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.025), dark);
  browLeft.position.set(-0.23, 0.14, 0.53);
  root.add(browLeft);

  const browRight = browLeft.clone();
  browRight.position.x = 0.23;
  root.add(browRight);

  const mouth = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.16, 8, 20), dark);
  mouth.position.set(0, -0.42, 0.55);
  mouth.rotation.z = Math.PI / 2;
  mouth.scale.set(1.1, 0.25, 0.35);
  root.add(mouth);

  return { head, mouth, browLeft, browRight, eyeLeft, eyeRight };
}

function animateRig(rig: AvatarRig, latest: LatestState, elapsed: number) {
  const expression = scaleExpression(expressionFor(latest.behavior), latest.intensity);
  const gaze = gazeFor(latest.gaze);
  const pose = poseFor(latest.pose, latest.intensity);
  const speakingElapsed = performance.now() - latest.speechStartedAt;
  const cueOpen = cueOpenness(latest.lipCue, speakingElapsed);
  const mouthOpen = latest.active
    ? THREE.MathUtils.clamp(Math.max(expression.baseMouth, cueOpen * 0.9 + expression.baseMouth * 0.35), 0.018, 0.42)
    : 0.025;
  const blink = Math.pow(Math.max(0, Math.sin(elapsed * 2.2)), 38);
  const breath = Math.sin(elapsed * 0.82) * 0.01;
  const microYaw = Math.sin(elapsed * 0.5) * 0.018;
  const behaviorNod = latest.behavior === "attentive" || latest.behavior === "polite_ask" ? Math.sin(elapsed * 1.12) * 0.006 : 0;
  const microPitch = Math.sin(elapsed * 0.42) * 0.008 + behaviorNod;

  rig.mixer?.update(1 / 60);

  rig.root.rotation.y = THREE.MathUtils.lerp(rig.root.rotation.y, pose.rootYaw + microYaw * 0.25, 0.1);
  rig.root.rotation.x = THREE.MathUtils.lerp(rig.root.rotation.x, pose.rootPitch, 0.1);
  rig.root.position.y = THREE.MathUtils.lerp(rig.root.position.y, pose.y + breath, 0.08);
  rig.root.position.z = THREE.MathUtils.lerp(rig.root.position.z, pose.z, 0.08);
  const currentScale = rig.root.scale.x || 1;
  const nextScale = THREE.MathUtils.lerp(currentScale, pose.scale, 0.08);
  rig.root.scale.setScalar(nextScale);
  applySkeletonPose(rig, expression, gaze, pose, microYaw, microPitch);
  animateGestures(rig.gestures, latest.behavior, latest.intensity, elapsed, mouthOpen);

  if (rig.morphMeshes.length) {
    for (const morph of rig.morphMeshes) {
      dampMorph(morph, ["jawOpen", "mouthOpen", "viseme_aa"], mouthOpen);
      dampMorph(morph, ["viseme_O", "mouthFunnel"], mouthOpen * 0.26 + expression.mouthFunnel);
      dampMorph(morph, ["viseme_E", "viseme_I"], mouthOpen * 0.16);
      dampMorph(morph, ["mouthSmile", "mouthSmile_L", "mouthSmileLeft", "mouthSmile_R", "mouthSmileRight"], expression.smile);
      dampMorph(morph, ["mouthFrownLeft", "mouthFrownRight"], expression.frown);
      dampMorph(morph, ["mouthPressLeft", "mouthPressRight"], expression.mouthPress);
      dampMorph(morph, ["browDown_L", "browDownLeft"], expression.browDown);
      dampMorph(morph, ["browDown_R", "browDownRight"], expression.browDown);
      dampMorph(morph, ["browInnerUp", "browOuterUpLeft", "browOuterUpRight"], expression.browUp);
      dampMorph(morph, ["eyeBlink_L", "eyeBlinkLeft", "eyesClosed"], blink);
      dampMorph(morph, ["eyeBlink_R", "eyeBlinkRight", "eyesClosed"], blink);
      dampMorph(morph, ["eyeLookUpLeft", "eyeLookUpRight", "eyesLookUp"], gaze.up);
      dampMorph(morph, ["eyeLookDownLeft", "eyeLookDownRight", "eyesLookDown"], gaze.down);
      dampMorph(morph, ["eyeLookInLeft", "eyeLookOutRight"], gaze.left);
      dampMorph(morph, ["eyeLookOutLeft", "eyeLookInRight"], gaze.right);
      dampMorph(morph, ["eyeSquint_L", "eyeSquintLeft", "eyeSquint_R", "eyeSquintRight"], expression.squint);
      dampMorph(morph, ["eyeWideLeft", "eyeWideRight"], expression.eyeWide);
      dampMorph(morph, ["mouthUpperUpLeft", "mouthUpperUpRight"], expression.upperLip);
      dampMorph(morph, ["cheekSquintLeft", "cheekSquintRight"], expression.cheekSquint);
      dampMorph(morph, ["noseSneerLeft", "noseSneerRight"], expression.noseSneer);
      dampMorph(morph, ["mouthDimpleLeft", "mouthDimpleRight"], expression.dimple);
    }
  }

  if (rig.fallback) {
    const fallback = rig.fallback;
    fallback.head.rotation.y = rig.root.rotation.y * 0.55;
    fallback.head.rotation.x = rig.root.rotation.x * 0.55;
    fallback.mouth.scale.y = THREE.MathUtils.lerp(fallback.mouth.scale.y, 0.16 + mouthOpen * 0.74, 0.28);
    fallback.browLeft.rotation.z = THREE.MathUtils.lerp(fallback.browLeft.rotation.z, expression.browAngle, 0.2);
    fallback.browRight.rotation.z = THREE.MathUtils.lerp(fallback.browRight.rotation.z, -expression.browAngle, 0.2);
    const eyeScale = Math.max(0.08, 0.62 - blink);
    fallback.eyeLeft.scale.y = THREE.MathUtils.lerp(fallback.eyeLeft.scale.y, eyeScale, 0.25);
    fallback.eyeRight.scale.y = THREE.MathUtils.lerp(fallback.eyeRight.scale.y, eyeScale, 0.25);
  }
}

function animateGestures(
  gestures: GestureRig | undefined,
  behavior: BehaviorSignal,
  intensity: number,
  elapsed: number,
  mouthOpen: number
) {
  if (!gestures) {
    return;
  }

  const strength = THREE.MathUtils.clamp(intensity, 0.25, 1);
  const pulse = Math.sin(elapsed * 2.4) * 0.012 + mouthOpen * 0.05;
  const target = gestureTargetFor(behavior, strength, pulse);

  gestures.group.position.x = THREE.MathUtils.lerp(gestures.group.position.x, target.groupX, 0.1);
  gestures.group.position.y = THREE.MathUtils.lerp(gestures.group.position.y, target.groupY, 0.1);
  gestures.group.position.z = THREE.MathUtils.lerp(gestures.group.position.z, target.groupZ, 0.1);

  applyObjectPose(
    gestures.leftHand,
    target.leftHand.position,
    target.leftHand.rotation,
    target.leftHand.scale,
    0.16
  );
  applyObjectPose(
    gestures.rightHand,
    target.rightHand.position,
    target.rightHand.rotation,
    target.rightHand.scale,
    0.16
  );
  applyObjectPose(
    gestures.leftSleeve,
    target.leftSleeve.position,
    target.leftSleeve.rotation,
    new THREE.Vector3(1, 1, 1),
    0.14
  );
  applyObjectPose(
    gestures.rightSleeve,
    target.rightSleeve.position,
    target.rightSleeve.rotation,
    new THREE.Vector3(1, 1, 1),
    0.14
  );
}

function gestureTargetFor(behavior: BehaviorSignal, strength: number, pulse: number) {
  const base = {
    groupX: 0,
    groupY: 0,
    groupZ: 0.18,
    leftHand: {
      position: new THREE.Vector3(-0.39, -0.38, 1.02),
      rotation: new THREE.Euler(1.35, 0.12, -0.52),
      scale: new THREE.Vector3(1, 0.72, 1.18)
    },
    rightHand: {
      position: new THREE.Vector3(0.39, -0.38, 1.02),
      rotation: new THREE.Euler(1.35, -0.12, 0.52),
      scale: new THREE.Vector3(1, 0.72, 1.18)
    },
    leftSleeve: {
      position: new THREE.Vector3(-0.58, -0.58, 0.62),
      rotation: new THREE.Euler(1.02, 0.1, -0.92)
    },
    rightSleeve: {
      position: new THREE.Vector3(0.58, -0.58, 0.62),
      rotation: new THREE.Euler(1.02, -0.1, 0.92)
    }
  };

  if (behavior === "polite_ask" || behavior === "summarize") {
    base.rightHand.position.set(0.31, -0.32 + pulse, 1.08 + strength * 0.06);
    base.rightHand.rotation.set(1.22, -0.2, 0.2);
    base.rightSleeve.rotation.set(0.96, -0.18, 0.72);
  }
  if (behavior === "attentive") {
    base.leftHand.position.y += pulse * 0.45;
    base.rightHand.position.y += pulse * 0.45;
  }
  if (behavior === "thinking") {
    base.rightHand.position.set(0.24, -0.2 + pulse, 0.92);
    base.rightHand.rotation.set(0.92, -0.34, 0.08);
    base.rightSleeve.position.set(0.48, -0.42, 0.58);
    base.rightSleeve.rotation.set(0.98, -0.26, 0.62);
  }
  if (behavior === "skeptical" || behavior === "serious_followup" || behavior === "firm_stop") {
    base.groupZ += 0.06 * strength;
    base.leftHand.position.set(-0.32, -0.31 + pulse, 1.08);
    base.rightHand.position.set(0.32, -0.31 + pulse, 1.08);
    base.leftHand.rotation.set(1.24, 0.18, -0.32);
    base.rightHand.rotation.set(1.24, -0.18, 0.32);
    base.leftSleeve.rotation.set(0.94, 0.16, -0.72);
    base.rightSleeve.rotation.set(0.94, -0.16, 0.72);
  }
  if (behavior === "encourage" || behavior === "warm_smile") {
    base.groupZ -= 0.02;
    base.leftHand.position.set(-0.45, -0.36 + pulse, 1.05);
    base.rightHand.position.set(0.45, -0.36 + pulse, 1.05);
    base.leftHand.rotation.set(1.28, 0.08, -0.72);
    base.rightHand.rotation.set(1.28, -0.08, 0.72);
  }

  return base;
}

function applyObjectPose(
  object: THREE.Object3D,
  position: THREE.Vector3,
  rotation: THREE.Euler,
  scale: THREE.Vector3,
  alpha: number
) {
  object.position.lerp(position, alpha);
  object.rotation.x = THREE.MathUtils.lerp(object.rotation.x, rotation.x, alpha);
  object.rotation.y = THREE.MathUtils.lerp(object.rotation.y, rotation.y, alpha);
  object.rotation.z = THREE.MathUtils.lerp(object.rotation.z, rotation.z, alpha);
  object.scale.lerp(scale, alpha);
}

function applySkeletonPose(
  rig: AvatarRig,
  expression: ReturnType<typeof expressionFor>,
  gaze: ReturnType<typeof gazeFor>,
  pose: ReturnType<typeof poseFor>,
  microYaw: number,
  microPitch: number
) {
  const bones = rig.bones;
  applyBoneRotation(bones.spine, pose.spinePitch * 0.28, pose.spineYaw * 0.18, pose.spineRoll * 0.12, 0.11);
  applyBoneRotation(bones.spine1, pose.spinePitch * 0.48, pose.spineYaw * 0.28, pose.spineRoll * 0.2, 0.11);
  applyBoneRotation(bones.spine2, pose.spinePitch * 0.72, pose.spineYaw * 0.4, pose.spineRoll * 0.25, 0.12);
  applyBoneRotation(
    bones.neck,
    pose.neckPitch + expression.headPitch * 0.38 + microPitch * 0.3,
    pose.headYaw * 0.3 + expression.headYaw * 0.35 + microYaw * 0.35,
    pose.headRoll * 0.35 + expression.headRoll * 0.35,
    0.14
  );
  applyBoneRotation(
    bones.head,
    pose.headPitch + expression.headPitch + microPitch,
    pose.headYaw + expression.headYaw + microYaw,
    pose.headRoll + expression.headRoll,
    0.14
  );
  applyBoneRotation(bones.leftEye, -gaze.down * 0.2 + gaze.up * 0.12, gaze.left * 0.18 - gaze.right * 0.14, 0, 0.2);
  applyBoneRotation(bones.rightEye, -gaze.down * 0.2 + gaze.up * 0.12, gaze.right * 0.18 - gaze.left * 0.14, 0, 0.2);
}

function applyBoneRotation(bone: RigBone | undefined, x: number, y: number, z: number, alpha: number) {
  if (!bone) {
    return;
  }
  bone.object.rotation.x = THREE.MathUtils.lerp(bone.object.rotation.x, bone.baseRotation.x + x, alpha);
  bone.object.rotation.y = THREE.MathUtils.lerp(bone.object.rotation.y, bone.baseRotation.y + y, alpha);
  bone.object.rotation.z = THREE.MathUtils.lerp(bone.object.rotation.z, bone.baseRotation.z + z, alpha);
}

function scaleExpression<T extends Record<string, number>>(expression: T, intensity: number): T {
  const scaled: Record<string, number> = { ...expression };
  const strength = THREE.MathUtils.clamp(intensity, 0.2, 1);
  for (const key of Object.keys(scaled)) {
    if (key === "headYaw" || key === "headPitch" || key === "baseMouth") {
      scaled[key] = expression[key];
    } else {
      scaled[key] = expression[key] * strength;
    }
  }
  return scaled as T;
}

function gazeFor(gaze: AvatarGaze) {
  if (gaze === "review") {
    return { up: 0.03, down: 0.34, left: 0.16, right: 0 };
  }
  if (gaze === "down") {
    return { up: 0, down: 0.42, left: 0, right: 0 };
  }
  return { up: 0.1, down: 0, left: 0, right: 0 };
}

function poseFor(pose: AvatarPose, intensity: number) {
  const strength = THREE.MathUtils.clamp(intensity, 0.25, 1);
  if (pose === "lean_in") {
    return {
      scale: 1.012 + strength * 0.012,
      y: 0.035,
      z: 0.055 + strength * 0.035,
      rootPitch: 0.004,
      rootYaw: 0.006,
      spinePitch: 0.08 + strength * 0.032,
      spineYaw: 0.01,
      spineRoll: 0,
      neckPitch: -0.032,
      headPitch: -0.052,
      headYaw: 0.018,
      headRoll: 0.008
    };
  }
  if (pose === "lean_back") {
    return {
      scale: 0.982 - strength * 0.008,
      y: -0.045,
      z: -0.055 - strength * 0.035,
      rootPitch: -0.004,
      rootYaw: -0.004,
      spinePitch: -0.085 - strength * 0.025,
      spineYaw: -0.008,
      spineRoll: 0,
      neckPitch: -0.058,
      headPitch: -0.068,
      headYaw: -0.01,
      headRoll: -0.004
    };
  }
  return {
    scale: 1,
    y: 0,
    z: 0,
    rootPitch: 0,
    rootYaw: 0,
    spinePitch: -0.045,
    spineYaw: 0,
    spineRoll: 0,
    neckPitch: -0.042,
    headPitch: -0.06,
    headYaw: 0,
    headRoll: 0
  };
}

function dampMorph(morph: MorphMesh, names: string[], target: number) {
  for (const name of names) {
    const index = morph.dictionary[name];
    if (index === undefined) {
      continue;
    }
    morph.influences[index] = THREE.MathUtils.lerp(morph.influences[index] ?? 0, THREE.MathUtils.clamp(target, 0, 1), 0.3);
  }
}

function cueOpenness(lipCue: LipCue, elapsedMs: number): number {
  if (elapsedMs > lipCue.durationMs || lipCue.cues.length === 0) {
    return 0;
  }
  for (let index = 0; index < lipCue.cues.length - 1; index += 1) {
    const current = lipCue.cues[index];
    const next = lipCue.cues[index + 1];
    if (elapsedMs >= current.t && elapsedMs <= next.t) {
      const span = Math.max(1, next.t - current.t);
      const alpha = THREE.MathUtils.clamp((elapsedMs - current.t) / span, 0, 1);
      return THREE.MathUtils.lerp(current.openness, next.openness, alpha);
    }
  }
  return lipCue.cues[lipCue.cues.length - 1].openness;
}

function expressionFor(behavior: BehaviorSignal) {
  switch (behavior) {
    case "attentive":
      return {
        headYaw: -0.01,
        headPitch: -0.016,
        headRoll: -0.008,
        smile: 0.16,
        frown: 0,
        mouthPress: 0.02,
        mouthFunnel: 0,
        browDown: 0.02,
        browUp: 0.12,
        squint: 0.02,
        eyeWide: 0.04,
        upperLip: 0.01,
        cheekSquint: 0.02,
        noseSneer: 0,
        dimple: 0.02,
        browAngle: 0.03,
        baseMouth: 0.025
      };
    case "thinking":
      return {
        headYaw: -0.04,
        headPitch: 0.045,
        headRoll: -0.02,
        smile: 0.02,
        frown: 0.05,
        mouthPress: 0.24,
        mouthFunnel: 0.02,
        browDown: 0.16,
        browUp: 0.1,
        squint: 0.08,
        eyeWide: 0,
        upperLip: 0.02,
        cheekSquint: 0.02,
        noseSneer: 0,
        dimple: 0,
        browAngle: -0.12,
        baseMouth: 0.02
      };
    case "skeptical":
      return {
        headYaw: 0.018,
        headPitch: -0.006,
        headRoll: 0.018,
        smile: 0.01,
        frown: 0.34,
        mouthPress: 0.34,
        mouthFunnel: 0.01,
        browDown: 0.58,
        browUp: 0.04,
        squint: 0.3,
        eyeWide: 0,
        upperLip: 0.03,
        cheekSquint: 0.08,
        noseSneer: 0.06,
        dimple: 0,
        browAngle: -0.18,
        baseMouth: 0.035
      };
    case "serious_followup":
      return {
        headYaw: 0.015,
        headPitch: -0.012,
        headRoll: 0.006,
        smile: 0,
        frown: 0.56,
        mouthPress: 0.42,
        mouthFunnel: 0.01,
        browDown: 0.86,
        browUp: 0.02,
        squint: 0.36,
        eyeWide: 0,
        upperLip: 0.04,
        cheekSquint: 0.12,
        noseSneer: 0.08,
        dimple: 0,
        browAngle: -0.2,
        baseMouth: 0.045
      };
    case "encourage":
      return {
        headYaw: 0,
        headPitch: -0.032,
        headRoll: -0.012,
        smile: 0.88,
        frown: 0,
        mouthPress: 0,
        mouthFunnel: 0,
        browDown: 0,
        browUp: 0.32,
        squint: 0.14,
        eyeWide: 0.04,
        upperLip: 0.12,
        cheekSquint: 0.22,
        noseSneer: 0,
        dimple: 0.12,
        browAngle: 0.1,
        baseMouth: 0.08
      };
    case "warm_smile":
      return {
        headYaw: 0,
        headPitch: -0.034,
        headRoll: -0.01,
        smile: 0.68,
        frown: 0,
        mouthPress: 0,
        mouthFunnel: 0,
        browDown: 0,
        browUp: 0.22,
        squint: 0.1,
        eyeWide: 0.02,
        upperLip: 0.08,
        cheekSquint: 0.18,
        noseSneer: 0,
        dimple: 0.1,
        browAngle: 0.08,
        baseMouth: 0.06
      };
    case "firm_stop":
      return {
        headYaw: 0,
        headPitch: -0.02,
        headRoll: 0,
        smile: 0,
        frown: 0.66,
        mouthPress: 0.52,
        mouthFunnel: 0,
        browDown: 0.92,
        browUp: 0,
        squint: 0.42,
        eyeWide: 0.02,
        upperLip: 0.02,
        cheekSquint: 0.12,
        noseSneer: 0.1,
        dimple: 0,
        browAngle: -0.24,
        baseMouth: 0.03
      };
    case "summarize":
      return {
        headYaw: 0,
        headPitch: -0.026,
        headRoll: 0,
        smile: 0.42,
        frown: 0,
        mouthPress: 0.04,
        mouthFunnel: 0.02,
        browDown: 0.02,
        browUp: 0.18,
        squint: 0.04,
        eyeWide: 0.02,
        upperLip: 0.04,
        cheekSquint: 0.05,
        noseSneer: 0,
        dimple: 0.03,
        browAngle: 0.02,
        baseMouth: 0.06
      };
    case "polite_ask":
      return {
        headYaw: 0,
        headPitch: -0.018,
        headRoll: 0.006,
        smile: 0.34,
        frown: 0,
        mouthPress: 0,
        mouthFunnel: 0,
        browDown: 0.02,
        browUp: 0.2,
        squint: 0.02,
        eyeWide: 0.03,
        upperLip: 0.04,
        cheekSquint: 0.04,
        noseSneer: 0,
        dimple: 0.04,
        browAngle: 0.04,
        baseMouth: 0.07
      };
    case "neutral_listen":
    default:
      return {
        headYaw: 0,
        headPitch: -0.016,
        headRoll: 0,
        smile: 0.12,
        frown: 0,
        mouthPress: 0,
        mouthFunnel: 0,
        browDown: 0.01,
        browUp: 0.04,
        squint: 0.01,
        eyeWide: 0.01,
        upperLip: 0,
        cheekSquint: 0.01,
        noseSneer: 0,
        dimple: 0,
        browAngle: 0,
        baseMouth: 0.02
      };
  }
}

function disposeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const material = mesh.material;
    if (Array.isArray(material)) {
      material.forEach((item) => item.dispose());
    } else if (material) {
      material.dispose();
    }
  });
}

function behaviorLabel(behavior: BehaviorSignal): string {
  const labels: Record<BehaviorSignal, string> = {
    neutral_listen: "倾听",
    attentive: "专注",
    polite_ask: "发问",
    thinking: "思考",
    skeptical: "核验",
    serious_followup: "追问",
    encourage: "鼓励",
    warm_smile: "微笑",
    firm_stop: "纠偏",
    summarize: "总结"
  };
  return labels[behavior];
}
