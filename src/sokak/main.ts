import * as THREE from 'three';
import { ProceduralAudio } from './audio/ProceduralAudio.js';
import { GameEngine } from './core/GameEngine.js';
import { SaveManager } from './core/SaveManager.js';
import { NEIGHBORHOODS, type NeighborhoodId } from './data/WorldData.js';
import { ActorRig, CrowdManager, type WorldPopupEvent } from './entities/ActorRig.js';
import { PixelRenderer } from './graphics/PixelRenderer.js';
import { StreetScene } from './graphics/StreetScene.js';
import { TrafficSystem } from './graphics/Traffic.js';
import { WeatherSystem } from './graphics/WeatherSystem.js';
import { DialogueUI } from './ui/Dialogue.js';
import { NotebookUI } from './ui/Notebook.js';
import { UIManager } from './ui/UIManager.js';

interface FloatingLabel {
  el: HTMLElement;
  worldPos: THREE.Vector3;
  ttl: number;
}

export function bootstrapGame(): void {
  const canvasContainer = document.getElementById('pixel-canvas-container')!;
  const uiRoot = document.getElementById('ui-root')!;
  const toastStack = document.getElementById('toast-stack')!;
  const dialogueBackdrop = document.getElementById('dialogue-backdrop')!;
  const notebookBackdrop = document.getElementById('notebook-backdrop')!;
  const floatingContainer = document.getElementById('floating-labels')!;

  const { engine, notice } = SaveManager.restoreOrFresh();
  const audio = new ProceduralAudio();

  const pixelRenderer = new PixelRenderer(canvasContainer);
  const streetScene = new StreetScene(pixelRenderer.scene);
  const weatherSystem = new WeatherSystem(pixelRenderer.scene);
  const traffic = new TrafficSystem(pixelRenderer.scene, () => audio.playCarPassby());
  const crowd = new CrowdManager(pixelRenderer.scene);

  const playerRig = new ActorRig(0x6b4f3b, 0x28323c);
  pixelRenderer.scene.add(playerRig.root);

  const cart=new THREE.Group();
  const frameMaterial=new THREE.MeshStandardMaterial({color:0x46736d});
  const frameBox=new THREE.BoxGeometry();
  function cartPart(x:number,y:number,z:number,w:number,h:number,d:number){
    const piece=new THREE.Mesh(frameBox,frameMaterial);
    piece.scale.set(w,h,d);
    piece.position.set(x,y,z);
    cart.add(piece);
  }
  cartPart(0,.36,0,1,.08,.68);
  const wheels:THREE.Mesh[]=[];
  for(const side of [-1,1]){
    cartPart(side*.48,.58,0,.05,.45,.68);
    cartPart(0,.58,side*.33,1,.45,.05);
    cartPart(.72,.75,side*.27,.55,.05,.05);
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.08,10),
      new THREE.MeshStandardMaterial({color:0x23212a}));
    wheel.rotation.x=Math.PI/2;
    wheel.position.set(-.17,.22,side*.39);
    cart.add(wheel);
    wheels.push(wheel);
  }
  pixelRenderer.scene.add(cart);

  let activeNeighborhoodId: NeighborhoodId | null = null;
  let facingDir: 1 | -1 = 1;
  const pressedKeys = new Set<string>();
  const floatingLabels: FloatingLabel[] = [];

  const syncNeighborhoodScene = (): void => {
    const s = engine.getState();
    if (activeNeighborhoodId !== s.neighborhoodId) {
      activeNeighborhoodId = s.neighborhoodId;
      const isNight = s.hourFloat >= 17.5 || s.hourFloat < 6.75;
      streetScene.buildNeighborhood(NEIGHBORHOODS[s.neighborhoodId], isNight);
      crowd.clearAll();
    }
    if (s.inventory.hasWinterCoat) playerRig.setCoatColor(0x1d4e89);
    else if (s.inventory.hasSweater) playerRig.setCoatColor(0x4a6b53);
    else playerRig.setCoatColor(0x6b4f3b);
  };

  const dialogueUI = new DialogueUI(dialogueBackdrop, () => {
    syncNeighborhoodScene();
    SaveManager.write(engine.getState());
  });

  const notebookUI = new NotebookUI(notebookBackdrop);

  const ui = new UIManager(uiRoot, toastStack, {
    onInteractSpot: (spot) => {
      audio.unlock();
      dialogueUI.open(engine, spot);
    },
    onToggleBegging: () => {
      audio.unlock();
      ui.showToast(engine.toggleBegging(), 'info');
    },
    onCyclePosture: () => {
      audio.unlock();
      ui.showToast(engine.cycleBeggingPosture(), 'info');
    },
    onStashCash: () => {
      audio.unlock();
      ui.showToast(engine.stashPocketCash(), 'good');
    },
    onDrinkBottle: () => {
      audio.unlock();
      ui.showToast(engine.drinkCarriedWater(), 'info');
    },
    onRestStreet: () => {
      audio.unlock();
      const msg = engine.restOnStreet(2.0);
      ui.showToast(msg, msg.includes('uyandın') || msg.includes('çalındı') ? 'warning' : 'info');
      SaveManager.write(engine.getState());
    },
    onOpenNotebook: () => {
      audio.unlock();
      notebookUI.toggle(engine);
    },
    onSaveGame: () => {
      const res = SaveManager.write(engine.getState());
      ui.showToast(res.ok ? 'İlerleme güvenle kaydedildi.' : (res.error ?? 'Kayıt hatası'), res.ok ? 'good' : 'danger');
    },
    onResetGame: () => {
      if (window.confirm('Mevcut kaydı silip 1. Günden sıfırdan başlamak istiyor musun?')) {
        SaveManager.clearAll();
        engine.setState(GameEngine.createFreshState());
        syncNeighborhoodScene();
        ui.showToast('Yeni oyun başlatıldı (Gün 1 · 08:15).', 'info');
      }
    },
    onToggleMute: () => {
      audio.unlock();
      audio.toggleMute();
    },
    onTravel: (targetId) => {
      audio.unlock();
      ui.showToast(engine.travelToNeighborhood(targetId), 'info');
      syncNeighborhoodScene();
    }
  });

  if (notice) {
    ui.showToast(notice, 'info');
  } else {
    ui.showToast('Yürümek için WASD, ok tuşları veya sahnede sürükleme kullan. Hedefini defterde görebilirsin.');
  }

  const drag = { id: -1, x: 0, y: 0, dx: 0, dy: 0 };
  canvasContainer.addEventListener('pointerdown', e => {
    if (!e.isPrimary || engine.getState().escapedStreets) return;
    canvasContainer.setPointerCapture(e.pointerId);
    drag.dx = drag.dy = 0;
    drag.id = e.pointerId;
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  canvasContainer.addEventListener('pointermove', e => {
    if (drag.id !== e.pointerId) return;
    drag.dx = e.clientX - drag.x;
    drag.dy = e.clientY - drag.y;
  });
  const finishDrag = (e: PointerEvent) => {
    if (drag.id === e.pointerId) drag.id = -1;
  };
  canvasContainer.addEventListener('pointerup', finishDrag);
  canvasContainer.addEventListener('pointercancel', finishDrag);
  canvasContainer.addEventListener('lostpointercapture', finishDrag);

  const resetInput = (): void => {
    drag.id = -1;
    pressedKeys.clear();
  };

  window.addEventListener('blur', resetInput);
  window.addEventListener('pagehide', () => SaveManager.write(engine.getState()));
  document.addEventListener('visibilitychange', () => {
    audio.setHidden(document.hidden);
    if (document.hidden) resetInput();
  });

  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

  window.addEventListener('keydown', (e) => {
    audio.unlock();
    const code = e.code;

    if (e.defaultPrevented || engine.getState().escapedStreets) return;
    if (dialogueUI.isOpen() || notebookUI.isOpen()) {
      if (code === 'KeyN' && notebookUI.isOpen()) {
        e.preventDefault();
        notebookUI.close();
      }
      return;
    }

    if (e.repeat) return;
    pressedKeys.add(code);

    if (code === 'KeyE') {
      const spot = engine.findNearestSpot();
      if (spot) dialogueUI.open(engine, spot);
    } else if (code === 'KeyB') {
      ui.showToast(engine.toggleBegging(), 'info');
    } else if (code === 'KeyC') {
      ui.showToast(engine.cycleBeggingPosture(), 'info');
    } else if (code === 'KeyZ') {
      ui.showToast(engine.stashPocketCash(), 'good');
    } else if (code === 'KeyF') {
      ui.showToast(engine.drinkCarriedWater(), 'info');
    } else if (code === 'KeyR') {
      ui.showToast(engine.restOnStreet(2.0), 'info');
    } else if (code === 'KeyN') {
      notebookUI.toggle(engine);
    } else if (code === 'KeyM') {
      audio.toggleMute();
    } else if (code === 'Digit1') {
      engine.travelToNeighborhood('meydan_cami');
      syncNeighborhoodScene();
    } else if (code === 'Digit2') {
      engine.travelToNeighborhood('esnaf_carsisi');
      syncNeighborhoodScene();
    } else if (code === 'Digit3') {
      engine.travelToNeighborhood('sanayi_hurda');
      syncNeighborhoodScene();
    } else if (code === 'Digit4') {
      engine.travelToNeighborhood('altgecit_barinak');
      syncNeighborhoodScene();
    }
  });

  window.addEventListener('keyup', (e) => {
    pressedKeys.delete(e.code);
  });

  const spawnWorldPopup = (ev: WorldPopupEvent): void => {
    const el = document.createElement('div');
    el.className = 'world-pop';
    el.style.color = ev.positive ? 'var(--ui-good)' : 'var(--ui-muted)';
    el.textContent = ev.text;
    floatingContainer.appendChild(el);
    floatingLabels.push({ el, worldPos: ev.worldPos.clone(), ttl: 1.6 });
  };

  syncNeighborhoodScene();

  let lastTime = performance.now();
  let autoSaveTimer = 0;

  let buttons=0;
  function readPad(){
    if(document.hidden||!document.hasFocus()||!navigator.getGamepads)return null;
    const pad=Array.from(navigator.getGamepads()).find(p=>p?.connected);
    if(!pad){buttons=0;return null}
    let mask=0;
    pad.buttons.forEach((button,i)=>{if(button.pressed)mask|=1<<i});
    const edge=mask&~buttons;
    buttons=mask;
    const modal=dialogueUI.isOpen()?dialogueBackdrop:notebookUI.isOpen()?notebookBackdrop:null;
    if(modal){
      const options=Array.from(modal.querySelectorAll<HTMLButtonElement>('button:enabled'));
      const index=options.indexOf(document.activeElement as HTMLButtonElement);
      if(edge&2){dialogueUI.close();notebookUI.close()}
      else if(edge&1)options[Math.max(0,index)]?.click();
      else if(edge&0x3000)options[(Math.max(0,index)+(edge&0x1000?-1:1)+options.length)%options.length]?.focus();
    }else if(!engine.getState().escapedStreets){
      if(edge&1){
        const spot=engine.findNearestSpot();
        if(spot)dialogueUI.open(engine,spot);
      }else if(edge&4)ui.showToast(engine.toggleBegging(),'info');
      else if(edge&8)ui.showToast(engine.cycleBeggingPosture(),'info');
      else if(edge&512)notebookUI.toggle(engine);
    }
    return pad;
  }

  const frame = (now: number): void => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const s = engine.getState();
    const pad=readPad();
    const modalPaused = dialogueUI.isOpen() || notebookUI.isOpen() || s.escapedStreets || document.hidden;
    if (modalPaused) resetInput();
    uiRoot.inert = dialogueUI.isOpen() || notebookUI.isOpen();
    if (modalPaused) resetInput();

    let moveX = 0;
    let moveZ = 0;
    if (!modalPaused) {
      pixelRenderer.sampleFrame(dt);
      if(pad){
        moveX=Math.abs(pad.axes[0])>.22?pad.axes[0]:0;
        moveZ=Math.abs(pad.axes[1])>.22?pad.axes[1]:0;
        moveX+=Number(!!pad.buttons[15]?.pressed)-Number(!!pad.buttons[14]?.pressed);
        moveZ+=Number(!!pad.buttons[13]?.pressed)-Number(!!pad.buttons[12]?.pressed);
      }
      if (drag.id !== -1 && Math.hypot(drag.dx, drag.dy) > 10) {
        moveX = drag.dx;
        moveZ = drag.dy;
      }
      if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) moveX -= 1;
      if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) moveX += 1;
      if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) moveZ -= 1;
      if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) moveZ += 1;
    }

    const isMoving = moveX !== 0 || moveZ !== 0;
    if (isMoving) {
      if (s.isBegging) {
        s.isBegging = false;
      }
      if (moveX !== 0) facingDir = moveX > 0 ? 1 : -1;

      const len = Math.hypot(moveX, moveZ);
      const speed = 4.2 * engine.getMovementSpeedMultiplier();
      s.playerX = THREE.MathUtils.clamp(s.playerX + (moveX / len) * speed * dt, -18.5, 18.5);
      s.playerZ = THREE.MathUtils.clamp(s.playerZ + (moveZ / len) * speed * dt, -2.35, 1.85);
    }

    const micro = streetScene.sampleMicroclimate(s.playerX, s.playerZ);
    s.isShelteredUnderRoof = micro.sheltered;
    s.localHeatBonusC = micro.heatBonusC;

    if (!modalPaused) {
      engine.stepSimulation(dt / 60, isMoving);
      crowd.update(
        dt,
        engine,
        () => audio.playCoinClink(),
        (pop) => spawnWorldPopup(pop)
      );
      traffic.update(dt, s.hourFloat, NEIGHBORHOODS[s.neighborhoodId].zabitaHourlyRisk, s.playerX);
      weatherSystem.update(dt, s.hourFloat, s.weather, s.playerX);
      audio.updateFrame(dt, s.weather, s.physiology.coreTempC, s.isShelteredUnderRoof);

      autoSaveTimer += dt;
      if (autoSaveTimer >= 30) {
        autoSaveTimer = 0;
        SaveManager.write(s);
      }
    }

    for (const ev of engine.drainEvents()) {
      if (ev.type === 'zabita') {
        audio.playZabitaWhistle();
        ui.showToast(ev.text, 'danger');
      } else if (ev.type === 'donation' || ev.type === 'good') {
        ui.showToast(ev.text, 'good');
      } else if (ev.type === 'warning') {
        ui.showToast(ev.text, 'warning');
      } else {
        ui.showToast(ev.text, 'info');
      }
    }

    syncNeighborhoodScene();
    streetScene.updateNightLighting(s.hourFloat);

    const nearestSpot = engine.findNearestSpot();
    streetScene.updateTargetHighlight(nearestSpot, now * 0.001);

    cart.visible=s.inventory.hasCart;
    if(cart.visible){
      cart.position.set(s.playerX-1.12*facingDir,0,s.playerZ);
      cart.rotation.y=facingDir===1?0:Math.PI;
      for(const wheel of wheels)wheel.rotation.y=-s.playerX*facingDir/.22;
    }
    playerRig.root.position.set(s.playerX, 0, s.playerZ);
    playerRig.updateAnimation(dt, isMoving, s.isBegging, s.isShivering, facingDir);

    pixelRenderer.setPhysiologyVisuals(s.physiology.coreTempC, s.physiology.caloriesKcal);
    pixelRenderer.updateCameraFollow(s.playerX, s.playerZ, dt);
    pixelRenderer.render();
    if (!canvasContainer.dataset.view) canvasContainer.dataset.view = 'street3d';

    for (let i = floatingLabels.length - 1; i >= 0; i--) {
      const fl = floatingLabels[i];
      fl.ttl -= dt;
      fl.worldPos.y += dt * 0.55;
      if (fl.ttl <= 0) {
        fl.el.remove();
        floatingLabels.splice(i, 1);
      } else {
        const proj = pixelRenderer.projectToScreen(fl.worldPos);
        fl.el.style.left = `${proj.x.toFixed(1)}px`;
        fl.el.style.top = `${proj.y.toFixed(1)}px`;
        fl.el.style.opacity = Math.min(1, fl.ttl).toFixed(2);
      }
    }

    ui.update(engine, nearestSpot, audio.isMuted());
  };

  requestAnimationFrame(frame);
}

try {
  bootstrapGame();
} catch {
  document.getElementById('ui-root')!.innerHTML =
    '<div class="hud-bar">3B sahne açılamadı. WebGL 2 desteğini kontrol et. <a class="btn" href="./index.html">Ana menü</a></div>';

}
