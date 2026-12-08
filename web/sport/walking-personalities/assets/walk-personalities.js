import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = (id) => document.getElementById(id);

const WALKS = [
  {
    id: 'swagger', name: 'The Swagger', badge: 'SWAGGER WALK', tag: 'CONFIDENCE',
    color: '#ff6b5b', clip: 'swagger',
    mixTitle: 'Swagger Walk', mixDesc: 'Walking With A Swagger',
    deck: 'Walks like the sidewalk was personally reserved for them.',
    says: 'You are not late. You are making an entrance. The ground can wait.',
    signs: ['Shoulders slightly back', 'Steps land with intention', 'Eye contact with every mirror'],
    quote: '“Relax. I know.”',
    share: 'My walking personality is The Swagger. Apparently I do not enter rooms, I arrive in them.'
  },
  {
    id: 'sad', name: 'The Heartbroken Shuffle', badge: 'SAD WALK', tag: 'HEARTBROKEN',
    color: '#7aa2ff', clip: 'sad',
    mixTitle: 'Sad Walk', mixDesc: 'Walking Forward In A Sad Disposition',
    deck: 'Every step has a soundtrack that only the walker can hear.',
    says: 'You are not walking home. You are rehearsing the final scene of a very long film.',
    signs: ['Shoulders pulled inward', 'Feet drag a little', 'Head arrives before the body'],
    quote: '“It is fine. I am fine. Obviously.”',
    share: 'My walking personality is The Heartbroken Shuffle. Yes, there is a soundtrack.'
  },
  {
    id: 'drunk', name: 'The After-Party Stumble', badge: 'DRUNK WALK', tag: 'OFF BALANCE',
    color: '#f7b955', clip: 'drunk',
    mixTitle: 'Drunk Walk', mixDesc: 'Drunk Walk Forward',
    deck: 'Navigation is less a skill here and more a optimistic suggestion.',
    says: 'You know exactly where you are going. You just disagree with the floor about the route.',
    signs: ['Side-to-side drift', 'Late corrections', 'Confidence exceeds accuracy'],
    quote: '“The road moved.”',
    share: 'My walking personality is The After-Party Stumble. The road moved, not me.'
  },
  {
    id: 'catwalk', name: 'The Runway Walk', badge: 'CATWALK WALK', tag: 'MAIN CHARACTER',
    color: '#e58cff', clip: 'catwalk',
    mixTitle: 'Catwalk Walk', mixDesc: 'Catwalk Walk',
    deck: 'A trip to the bin is somehow a final walk in a fashion film.',
    says: 'You do not hurry. You give the moment the attention it clearly deserves.',
    signs: ['One foot crosses the other', 'Hips do the talking', 'Eyes fixed on the end of the runway'],
    quote: '“Natural lighting, please.”',
    share: 'My walking personality is The Runway Walk. Yes, even for coffee.'
  },
  {
    id: 'sneak', name: 'The Sneaky Exit', badge: 'SNEAK WALK', tag: 'LOW PROFILE',
    color: '#67d6a5', clip: 'sneak',
    mixTitle: 'Sneak Walk', mixDesc: 'Female Ninja Sneak Walk',
    deck: 'The art of leaving a room without becoming part of its story.',
    says: 'You have places to be and absolutely no wish to discuss them.',
    signs: ['Knees softly bent', 'Feet placed with care', 'Torso leaning into the plan'],
    quote: '“I was never here.”',
    share: 'My walking personality is The Sneaky Exit. You probably did not notice me leave.'
  },
  {
    id: 'texting', name: 'The Phone Zombie', badge: 'TEXTING AND WALKING', tag: 'DISTRACTED',
    color: '#65c7f2', clip: 'texting',
    mixTitle: 'Texting And Walking', mixDesc: 'Female Walking And Texting On Phone',
    deck: 'Technically moving. Mentally somewhere else entirely.',
    says: 'The conversation is happening now. Physics can wait until the next message.',
    signs: ['Eyes locked on screen', 'Arms held in text position', 'Near misses with doorframes'],
    quote: '“One sec, almost there.”',
    share: 'My walking personality is The Phone Zombie. I am here, but only physically.'
  },
  {
    id: 'shuffle', name: 'The Low-Battery Shuffle', badge: 'OLD MAN WALK', tag: 'LOW ENERGY',
    color: '#c6a878', clip: 'shuffle',
    mixTitle: 'Old Man Walk', mixDesc: 'Slow Old Man Shuffle Walk',
    deck: 'The body is running on two percent and refusing to shut down.',
    says: 'You are saving energy for something important, or possibly just for sitting down later.',
    signs: ['Short steps', 'Feet stay close to the floor', 'No wasted motion'],
    quote: '“Almost there.”',
    share: 'My walking personality is The Low-Battery Shuffle. Please do not ask me to hurry.'
  },
  {
    id: 'injured', name: 'The Dramatic Limp', badge: 'INJURED WALK', tag: 'INJURED',
    color: '#ff8f8f', clip: 'injured',
    mixTitle: 'Injured Walk', mixDesc: 'Injured Walking',
    deck: 'One step tells a story that has already been told four times today.',
    says: 'You are brave, misunderstood, and mildly concerned about the carpet.',
    signs: ['Weight shifted to one side', 'Protective shoulder', 'Every step slightly negotiated'],
    quote: '“It hurts more when people watch.”',
    share: 'My walking personality is The Dramatic Limp. It hurts more when people watch.'
  },
  {
    id: 'happy', name: 'The Bouncing Optimist', badge: 'HAPPY WALK', tag: 'GOOD MOOD',
    color: '#ffd166', clip: 'happy',
    mixTitle: 'Happy Walk', mixDesc: 'Happy Walking Forward',
    deck: 'A walk with a small spring in the step and no apparent reason not to smile.',
    says: 'You have somewhere to be and you are genuinely pleased about it.',
    signs: ['Light heel-to-toe rhythm', 'Arms swing freely', 'Head lifts with each step'],
    quote: '“Could be worse. Is not.”',
    share: 'My walking personality is The Bouncing Optimist. Could be worse, is not.'
  }
];

const stage = $('wp-stage');
const canvas = $('wp-canvas');
const loading = $('wp-loading');
if (!stage || !canvas || !loading) throw new Error('Walking personalities stage missing');

let renderer, scene, camera, controls, mixer, model, current, clock, clips = [];
let active = WALKS[0];
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let speedIndex = 1;
const speeds = [0.75, 1, 1.25];
let front = true;
let ready = false;

function setAccent(color) {
  document.documentElement.style.setProperty('--wp-accent', color);
}

function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value;
}

function updateReadout(w) {
  const i = WALKS.indexOf(w) + 1;
  setAccent(w.color);
  setText('wp-index', String(i).padStart(2, '0') + ' / 09');
  setText('wp-tag', w.tag);
  setText('wp-name', w.name);
  setText('wp-deck', w.deck);
  setText('wp-says', w.says);
  setText('wp-quote', w.quote);
  setText('wp-stage-badge', w.badge);
  setText('wp-source', `Animation: Mixamo — ${w.mixTitle} / ${w.mixDesc}`);
  const signs = $('wp-signs');
  signs.innerHTML = '';
  w.signs.forEach((s) => {
    const li = document.createElement('li');
    li.textContent = s;
    signs.appendChild(li);
  });
  document.querySelectorAll('.wp-card').forEach((b) => {
    const on = b.dataset.walk === w.id;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  updateShare(w);
}

function resultUrl(w) {
  const u = new URL(location.href);
  u.search = '';
  u.searchParams.set('walk', w.id);
  return u.toString();
}

function updateShare(w) {
  const url = resultUrl(w);
  const text = w.share;
  const x = $('wp-share-x');
  const wa = $('wp-share-wa');
  if (x) x.href = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url);
  if (wa) wa.href = 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url);
}

async function copyLink() {
  const url = resultUrl(active);
  try {
    await navigator.clipboard.writeText(url);
    const b = $('wp-share-copy');
    const old = b.textContent;
    b.textContent = 'Copied!';
    setTimeout(() => { b.textContent = old; }, 1400);
  } catch {
    prompt('Copy this link:', url);
  }
}

function switchWalk(id, opts = {}) {
  const w = WALKS.find((x) => x.id === id);
  if (!w) return;
  active = w;
  updateReadout(w);
  if (!ready || !mixer) return;
  const clip = THREE.AnimationClip.findByName(clips, w.clip);
  if (!clip) {
    console.warn('clip missing', w.clip, clips.map((a) => a.name));
    return;
  }
  const next = mixer.clipAction(clip);
  next.reset();
  next.setLoop(THREE.LoopRepeat, Infinity);
  next.clampWhenFinished = false;
  next.timeScale = speeds[speedIndex];
  next.paused = !playing;
  if (current && current !== next) {
    current.crossFadeTo(next, 0.28, false);
    next.play();
  } else {
    next.play();
  }
  current = next;
  if (opts.scroll) stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function setView(toFront) {
  front = toFront;
  if (!camera || !controls) return;
  camera.position.set(front ? 0 : 2.8, 1.0, front ? 2.8 : 0);
  controls.target.set(0, 0.78, 0);
  controls.update();
  setText('wp-view', front ? 'Front view' : 'Side view');
}

function initScene() {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(34, stage.clientWidth / stage.clientHeight, 0.1, 100);
  setView(true);

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0.78, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * 0.24;
  controls.maxPolarAngle = Math.PI * 0.62;
  canvas.style.touchAction = 'pan-y';
  setView(true);

  scene.add(new THREE.HemisphereLight(0xd9e6ff, 0x1a1e26, 2.1));
  const key = new THREE.DirectionalLight(0xfff2e8, 3.1);
  key.position.set(2.4, 4.2, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -2; key.shadow.camera.right = 2;
  key.shadow.camera.top = 2; key.shadow.camera.bottom = -2;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x8db4ff, 1.1);
  fill.position.set(-3, 2, -2);
  scene.add(fill);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 64),
    new THREE.MeshStandardMaterial({ color: 0x151c26, roughness: 0.92, metalness: 0.02 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.012;
  floor.receiveShadow = true;
  scene.add(floor);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.55, 1.57, 80),
    new THREE.MeshBasicMaterial({ color: 0x3d4d60, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.008;
  scene.add(ring);
  const grid = new THREE.GridHelper(3.2, 16, 0x2a3646, 0x202b38);
  grid.position.y = -0.006;
  grid.material.transparent = true;
  grid.material.opacity = 0.42;
  scene.add(grid);

  clock = new THREE.Clock();
  const loader = new GLTFLoader();
  loader.load('./assets/walking-lady.glb?v=4', (gltf) => {
    model = gltf.scene;
    model.scale.setScalar(1.55);
    clips = gltf.animations || [];
    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (o.material) o.material.envMapIntensity = 0.8;
      }
    });
    scene.add(model);
    mixer = new THREE.AnimationMixer(model);
    setView(front);
    ready = true;
    loading.classList.add('done');
    switchWalk(active.id);
  }, undefined, (err) => {
    console.error(err);
    loading.textContent = 'Could not load the 3D character.';
  });

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  new ResizeObserver(resize).observe(stage);

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (mixer) mixer.update(dt);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

function bindUI() {
  document.querySelectorAll('[data-walk]').forEach((b) => {
    b.addEventListener('click', () => switchWalk(b.dataset.walk, { scroll: true }));
  });
  document.querySelectorAll('[data-walk-jump]').forEach((b) => {
    b.addEventListener('click', () => switchWalk(b.dataset.walkJump, { scroll: true }));
  });
  $('wp-random').addEventListener('click', () => {
    const pool = WALKS.filter((w) => w.id !== active.id);
    switchWalk(pool[Math.floor(Math.random() * pool.length)].id);
  });
  $('wp-play').addEventListener('click', (e) => {
    playing = !playing;
    if (current) current.paused = !playing;
    e.currentTarget.textContent = playing ? 'Pause' : 'Play';
    e.currentTarget.setAttribute('aria-pressed', String(!playing));
  });
  $('wp-speed').addEventListener('click', () => {
    speedIndex = (speedIndex + 1) % speeds.length;
    const s = speeds[speedIndex];
    if (mixer) mixer.timeScale = s;
    setText('wp-speed', `Speed ${s}×`);
  });
  $('wp-view').addEventListener('click', () => setView(!front));
  $('wp-share-copy').addEventListener('click', copyLink);
  $('wp-share-main').addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, text: active.share, url: resultUrl(active) });
        return;
      } catch (e) { /* user canceled: fall through */ }
    }
    copyLink();
  });
  if (!playing) {
    setText('wp-play', 'Play');
    $('wp-play').setAttribute('aria-pressed', 'true');
  }
}

const initial = new URLSearchParams(location.search).get('walk');
updateReadout(WALKS.find((w) => w.id === initial) || WALKS[0]);
bindUI();
initScene();
