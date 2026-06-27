import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { missions, type Mission } from "./data/missions";
import { createMarsTexture } from "./marsTexture";
import { latLonToVector3, missionRadius, MARS_RADIUS } from "./spaceMath";

type FocusRequest = {
  mission: Mission;
  nonce: number;
};

function App() {
  const [selectedMission, setSelectedMission] = useState<Mission>(missions[0]);
  const [focusRequest, setFocusRequest] = useState<FocusRequest>({
    mission: missions[0],
    nonce: 0,
  });

  const focusMission = useCallback((mission: Mission) => {
    setSelectedMission(mission);
    setFocusRequest((current) => ({ mission, nonce: current.nonce + 1 }));
  }, []);

  return (
    <main className="app-shell">
      <MarsScene
        selectedMission={selectedMission}
        focusRequest={focusRequest}
        onSelectMission={focusMission}
      />

      <section className="topbar" aria-label="Mission controls">
        <div className="brand">
          <p>Wandering Stars</p>
          <span>Mars mission field</span>
        </div>
        <MissionSearch onSelectMission={focusMission} />
      </section>

      <MissionCard mission={selectedMission} />
    </main>
  );
}

type MissionSearchProps = {
  onSelectMission: (mission: Mission) => void;
};

function MissionSearch({ onSelectMission }: MissionSearchProps) {
  const [query, setQuery] = useState("");

  const filteredMissions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return missions;
    }

    return missions.filter((mission) =>
      `${mission.name} ${mission.agency} ${mission.locationName}`
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [query]);
  const showResults = query.trim().length > 0;

  return (
    <div className="search-panel">
      <input
        aria-label="Search missions"
        type="search"
        placeholder="Fly to mission"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {showResults ? (
        <div className="search-results" role="listbox" aria-label="Mission results">
          {filteredMissions.map((mission) => (
            <button
              key={mission.name}
              type="button"
              data-mission={mission.name}
              onClick={() => onSelectMission(mission)}
            >
              <span>{mission.name}</span>
              <small>{mission.type}</small>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

type MissionCardProps = {
  mission: Mission;
};

function MissionCard({ mission }: MissionCardProps) {
  return (
    <aside className="mission-card" aria-live="polite">
      <div className="mission-card__meta">
        <span>{mission.status}</span>
        <span>{mission.type}</span>
      </div>
      <h1>{mission.name}</h1>
      <dl>
        <div>
          <dt>Agency</dt>
          <dd>{mission.agency}</dd>
        </div>
        <div>
          <dt>Location</dt>
          <dd>{mission.locationName}</dd>
        </div>
        <div>
          <dt>Position</dt>
          <dd>
            {mission.lat.toFixed(2)} deg, {mission.lon.toFixed(2)} deg
          </dd>
        </div>
        <div>
          <dt>Altitude</dt>
          <dd>{mission.altitudeKm.toLocaleString()} km</dd>
        </div>
      </dl>
      <p>{mission.summary}</p>
    </aside>
  );
}

type MarsSceneProps = {
  selectedMission: Mission;
  focusRequest: FocusRequest;
  onSelectMission: (mission: Mission) => void;
};

function MarsScene({
  selectedMission,
  focusRequest,
  onSelectMission,
}: MarsSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const sceneStateRef = useRef<SceneState | null>(null);

  const handleMount = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) {
        sceneStateRef.current?.dispose();
        sceneStateRef.current = null;
        rendererRef.current = null;
        cameraRef.current = null;
        mountRef.current = null;
        return;
      }

      if (mountRef.current === node) {
        return;
      }

      mountRef.current = node;
      const sceneState = createScene(node, onSelectMission);
      sceneStateRef.current = sceneState;
      rendererRef.current = sceneState.renderer;
      cameraRef.current = sceneState.camera;
      sceneState.setSelectedMission(selectedMission);
    },
    [onSelectMission, selectedMission],
  );

  useEffect(() => {
    sceneStateRef.current?.setSelectedMission(selectedMission);
  }, [selectedMission]);

  useEffect(() => {
    if (focusRequest.nonce > 0) {
      sceneStateRef.current?.flyToMission(focusRequest.mission);
    }
  }, [focusRequest]);

  return <div className="scene-host" ref={handleMount} />;
}

type SceneState = {
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  setSelectedMission: (mission: Mission) => void;
  flyToMission: (mission: Mission) => void;
  dispose: () => void;
};

type MarkerRecord = {
  mission: Mission;
  group: THREE.Group;
  pulse: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  label: CSS2DLabel;
  basePosition: THREE.Vector3;
  orbitRadius: number;
  orbitPhase: number;
  orbitTilt: number;
};

type CSS2DLabel = {
  element: HTMLButtonElement;
  bind: (object: THREE.Object3D) => void;
  update: (camera: THREE.Camera, width: number, height: number) => void;
  dispose: () => void;
};

function createScene(
  container: HTMLDivElement,
  onSelectMission: (mission: Mission) => void,
): SceneState {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x030306, 0.028);

  const camera = new THREE.PerspectiveCamera(
    42,
    container.clientWidth / container.clientHeight,
    0.1,
    100,
  );
  camera.position.set(0, 1.4, 7.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  container.appendChild(renderer.domElement);

  const labelLayer = document.createElement("div");
  labelLayer.className = "marker-layer";
  container.appendChild(labelLayer);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const target = new THREE.Vector3(0, 0, 0);
  let selectedMissionName = missions[0].name;
  let desiredCameraPosition = camera.position.clone();
  let frameId = 0;
  let pointerDownAt = new THREE.Vector2();
  let isDragging = false;
  let yaw = 0.28;
  let pitch = 0.18;
  let cameraDistance = 7.2;

  scene.add(new THREE.AmbientLight(0x765344, 1.1));
  const sun = new THREE.DirectionalLight(0xffd7b2, 4.8);
  sun.position.set(-4, 3, 5);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x6f9cff, 1.7);
  rim.position.set(5, 0.8, -5);
  scene.add(rim);

  const stars = createStarField();
  scene.add(stars);

  const marsGroup = new THREE.Group();
  scene.add(marsGroup);

  const mars = new THREE.Mesh(
    new THREE.SphereGeometry(MARS_RADIUS, 96, 96),
    new THREE.MeshStandardMaterial({
      map: createMarsTexture(),
      roughness: 1,
      metalness: 0,
      color: "#d47a4a",
    }),
  );
  marsGroup.add(mars);

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(MARS_RADIUS * 1.025, 96, 96),
    new THREE.MeshBasicMaterial({
      color: "#f08f62",
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    }),
  );
  marsGroup.add(atmosphere);

  const orbitRoot = new THREE.Group();
  scene.add(orbitRoot);

  const markers: MarkerRecord[] = missions.map((mission, index) => {
    const marker = createMissionMarker(mission, index, labelLayer, onSelectMission);
    scene.add(marker.group);

    if (mission.type === "orbiter") {
      orbitRoot.add(createOrbitPath(marker.orbitRadius, marker.orbitTilt));
    }

    return marker;
  });

  const markerMeshes = markers.map((marker) => marker.pulse);

  function updateCamera() {
    const x = Math.sin(yaw) * Math.cos(pitch) * cameraDistance;
    const y = Math.sin(pitch) * cameraDistance;
    const z = Math.cos(yaw) * Math.cos(pitch) * cameraDistance;
    desiredCameraPosition.set(x, y, z);
  }

  function setSelectedMission(mission: Mission) {
    selectedMissionName = mission.name;
    markers.forEach((marker) => {
      marker.label.element.classList.toggle(
        "is-selected",
        marker.mission.name === selectedMissionName,
      );
    });
  }

  function flyToMission(mission: Mission) {
    const position = latLonToVector3(
      mission.lat,
      mission.lon,
      missionRadius(mission.altitudeKm),
    );
    const direction = position.clone().normalize();
    const flyDistance = mission.type === "orbiter" ? 6.4 : 5.4;
    desiredCameraPosition = direction.multiplyScalar(flyDistance);
    cameraDistance = flyDistance;
    yaw = Math.atan2(desiredCameraPosition.x, desiredCameraPosition.z);
    pitch = Math.asin(desiredCameraPosition.y / flyDistance);
  }

  function handlePointerDown(event: PointerEvent) {
    pointerDownAt.set(event.clientX, event.clientY);
    isDragging = false;
  }

  function handlePointerMove(event: PointerEvent) {
    if (event.buttons !== 1) {
      return;
    }

    const deltaX = event.clientX - pointerDownAt.x;
    const deltaY = event.clientY - pointerDownAt.y;
    if (Math.abs(deltaX) + Math.abs(deltaY) > 4) {
      isDragging = true;
    }

    yaw -= deltaX * 0.004;
    pitch = THREE.MathUtils.clamp(pitch + deltaY * 0.003, -0.95, 0.95);
    pointerDownAt.set(event.clientX, event.clientY);
    updateCamera();
  }

  function handleWheel(event: WheelEvent) {
    event.preventDefault();
    cameraDistance = THREE.MathUtils.clamp(cameraDistance + event.deltaY * 0.004, 4.3, 10);
    updateCamera();
  }

  function handleClick(event: MouseEvent) {
    if (isDragging) {
      return;
    }

    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const [hit] = raycaster.intersectObjects(markerMeshes, false);
    if (hit) {
      const marker = markers.find((item) => item.pulse === hit.object);
      if (marker) {
        onSelectMission(marker.mission);
      }
    }
  }

  function handleResize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }

  renderer.domElement.addEventListener("pointerdown", handlePointerDown);
  renderer.domElement.addEventListener("pointermove", handlePointerMove);
  renderer.domElement.addEventListener("click", handleClick);
  renderer.domElement.addEventListener("wheel", handleWheel, { passive: false });
  window.addEventListener("resize", handleResize);

  function animate(time: number) {
    const elapsed = time * 0.001;
    frameId = window.requestAnimationFrame(animate);

    marsGroup.rotation.y += 0.0009;
    orbitRoot.rotation.y -= 0.00045;
    stars.rotation.y += 0.00008;

    camera.position.lerp(desiredCameraPosition, 0.035);
    camera.lookAt(target);

    markers.forEach((marker, index) => {
      if (marker.mission.type === "orbiter") {
        const angle = elapsed * (0.2 + index * 0.018) + marker.orbitPhase;
        marker.group.position.set(
          Math.cos(angle) * marker.orbitRadius,
          Math.sin(angle) * Math.sin(marker.orbitTilt) * marker.orbitRadius,
          Math.sin(angle) * Math.cos(marker.orbitTilt) * marker.orbitRadius,
        );
      } else {
        marker.group.position.copy(
          marker.basePosition.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), marsGroup.rotation.y),
        );
      }

      const isSelected = marker.mission.name === selectedMissionName;
      const scale = isSelected ? 1.35 : 1;
      marker.group.scale.setScalar(scale + Math.sin(elapsed * 3 + index) * 0.035);
      marker.pulse.material.opacity = isSelected ? 0.95 : 0.68;
      marker.label.update(camera, container.clientWidth, container.clientHeight);
    });

    renderer.render(scene, camera);
  }

  updateCamera();
  frameId = window.requestAnimationFrame(animate);

  return {
    camera,
    renderer,
    setSelectedMission,
    flyToMission,
    dispose() {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("click", handleClick);
      renderer.domElement.removeEventListener("wheel", handleWheel);
      markers.forEach((marker) => marker.label.dispose());
      renderer.dispose();
      container.replaceChildren();
    },
  };
}

function createMissionMarker(
  mission: Mission,
  index: number,
  labelLayer: HTMLDivElement,
  onSelectMission: (mission: Mission) => void,
): MarkerRecord {
  const group = new THREE.Group();
  const orbitRadius = missionRadius(mission.altitudeKm);
  const basePosition = latLonToVector3(mission.lat, mission.lon, orbitRadius);
  const color = mission.type === "orbiter" ? "#8ee7ff" : "#ffd078";

  const pulse = new THREE.Mesh(
    new THREE.SphereGeometry(mission.type === "orbiter" ? 0.055 : 0.07, 24, 24),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.72,
    }),
  );
  pulse.userData.missionName = mission.name;
  group.add(pulse);

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(mission.type === "orbiter" ? 0.105 : 0.14, 24, 24),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
    }),
  );
  group.add(halo);

  if (mission.type === "rover") {
    const normal = basePosition.clone().normalize();
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.24, 8),
      new THREE.MeshBasicMaterial({ color: "#ffd078", transparent: true, opacity: 0.76 }),
    );
    mast.position.copy(normal.clone().multiplyScalar(0.1));
    mast.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
    group.add(mast);
  }

  const label = createLabel(mission, labelLayer, onSelectMission);
  group.position.copy(basePosition);
  label.bind(group);

  return {
    mission,
    group,
    pulse,
    label,
    basePosition,
    orbitRadius,
    orbitPhase: index * 1.7,
    orbitTilt: THREE.MathUtils.degToRad(18 + index * 7),
  };
}

function createLabel(
  mission: Mission,
  labelLayer: HTMLDivElement,
  onSelectMission: (mission: Mission) => void,
): CSS2DLabel {
  const element = document.createElement("button");
  element.className = "marker-label";
  element.type = "button";
  element.dataset.mission = mission.name;
  element.textContent = mission.name;
  element.addEventListener("click", () => onSelectMission(mission));
  labelLayer.appendChild(element);

  const vector = new THREE.Vector3();
  let boundObject: THREE.Object3D | null = null;

  return {
    element,
    bind(object) {
      boundObject = object;
    },
    update(camera, width, height) {
      const parent = element.parentElement;
      if (!parent) {
        return;
      }

      if (!boundObject) {
        return;
      }

      vector.copy(boundObject.getWorldPosition(new THREE.Vector3())).project(camera);
      const isSelected = element.classList.contains("is-selected");
      const visible = vector.z < 1 && isSelected;
      element.style.opacity = visible ? "1" : "0";
      element.style.transform = `translate(-50%, -50%) translate(${(vector.x * 0.5 + 0.5) * width}px, ${(-vector.y * 0.5 + 0.5) * height}px)`;
    },
    dispose() {
      element.remove();
    },
  };
}

function createOrbitPath(radius: number, tilt: number) {
  const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, Math.PI * 2);
  const points = curve.getPoints(180).map((point) => new THREE.Vector3(point.x, 0, point.y));
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: "#80cfff",
    transparent: true,
    opacity: 0.18,
  });
  const line = new THREE.LineLoop(geometry, material);
  line.rotation.x = tilt;
  return line;
}

function createStarField() {
  const count = 1700;
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i += 1) {
    const radius = 18 + Math.random() * 24;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: "#ffffff",
    size: 0.026,
    transparent: true,
    opacity: 0.72,
    sizeAttenuation: true,
  });

  return new THREE.Points(geometry, material);
}

export default App;
