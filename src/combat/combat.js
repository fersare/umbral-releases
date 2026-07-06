import { G } from '../state.js';
import {
  ENEMY_COOLDOWNS, WARNING_DURATION, PLAYER_COOLDOWNS,
  ACTION_BTN_MAP, ACTION_BAR_MAP
} from '../data/combat.js';
import { ENEMY_PATTERNS } from '../data/world.js';
import { WORLD_SKILLS_POOL } from '../data/classes.js';
import { Music } from '../systems/audio.js';
import { flash, flashParry } from '../ui/notifications.js';
import {
  logCombat, updateEnemyBar, updateEnemyStatusUI, showEnemyIntent,
  updateCombatItemButtons, updateCombatSkillButtons, showCombatToggleBar, hideCombatToggleBar,
  showAttackWarning, spawnDamageNumber, hitEnemyAvatar, shakePanel, stunEnemyAvatar,
  clearAttackWarning, updateTransformUI
} from '../ui/combatUI.js';
import { applyEquipEffects, getEquipBonuses, getEquipEffects } from '../systems/equipment.js';
import { addToBestiary } from '../systems/progression.js';
import { getActiveAllies } from '../controllers/partyController.js';
import { renderMiniMap } from '../systems/world.js';
import { reportKill } from '../controllers/questController.js';
import {
  streamCombatTransition, gainXP, addSystem, setQuickActions, updateUI,
  learnWorldSkill, clearTransformCooldown, clearItemOutCooldown
} from '../app.js';

export function getEnemyStatBudget(isBoss) {
  const lv = G.level;
  // HP base del jugador como referencia
  const playerHp = G.maxHp;
  // Un enemigo normal debería durar ~4-7 turnos de ataque del jugador
  // Un jefe ~8-14 turnos
  const playerDmgPerTurn = G.str + 8; // estimado conservador
  const minTurns = isBoss ? 8  : 4;
  const maxTurns = isBoss ? 14 : 7;
  const hpMin = playerDmgPerTurn * minTurns;
  const hpMax = playerDmgPerTurn * maxTurns;
  // ATK del enemigo: puede quitar entre 8% y 20% del maxHp del jugador por turno
  const atkMin = Math.floor(playerHp * 0.08);
  const atkMax = Math.floor(playerHp * (isBoss ? 0.22 : 0.18));
  return { hpMin, hpMax, atkMin, atkMax };
}

export function clampEnemyStats(enemyData) {
  const isBoss = (enemyData.enemyMaxHp || enemyData.enemyHp || 0) >= 200;
  const budget = getEnemyStatBudget(isBoss);
  // Si el AI manda valores muy fuera del rango, los normalizamos
  let hp    = enemyData.enemyHp    || budget.hpMin;
  let maxHp = enemyData.enemyMaxHp || hp;
  // Clamp HP al rango válido (toleramos hasta 30% extra para variedad)
  const ceil = Math.floor(budget.hpMax * 1.3);
  const floor = Math.floor(budget.hpMin * 0.7);
  maxHp = Math.max(floor, Math.min(ceil, maxHp));
  hp    = Math.min(maxHp, Math.max(floor, hp));
  // ATK derivado del HP, limitado al budget
  let atk = Math.floor(maxHp / 8);
  atk = Math.max(budget.atkMin, Math.min(budget.atkMax, atk));
  return { hp, maxHp, atk };
}

export function startCombat(enemyData) {
  G.inCombat = true;
  G.combatStarted = false;
  G.defending = false;
  const { hp, maxHp, atk } = clampEnemyStats(enemyData);
  G.enemy = {
    name: enemyData.enemyName,
    title: enemyData.enemyTitle,
    avatar: enemyData.enemyAvatar || '👹',
    hp,
    maxHp,
    atk,
    pattern: enemyData.pattern || 'default',
    nextAttack: null,
    turnCount: 0,
    buffed: false,
  };

  document.getElementById('combat-panel').classList.add('active');
  showCombatToggleBar();
  document.getElementById('enemy-name').textContent = G.enemy.name;
  document.getElementById('enemy-title').textContent = G.enemy.title;
  document.getElementById('enemy-avatar').textContent = G.enemy.avatar;
  document.getElementById('player-input').placeholder = '(En combate — usa los botones de acción)';
  document.getElementById('send-btn').disabled = true;
  document.getElementById('combat-log').innerHTML = '';

  // Show element/weakness
  const pat = getEnemyPattern();
  const elemEl = document.getElementById('enemy-element');
  if (pat.element !== 'phys') {
    const weakLabel = pat.weakness ? ` · Débil: ${pat.weakness}` : '';
    elemEl.innerHTML = `<span class="elem-tag ${pat.element}">${pat.element.toUpperCase()}</span>${pat.weakness ? `<span class="elem-tag ${pat.weakness}" style="opacity:0.6">⚡ Débil</span>` : ''}`;
  } else {
    elemEl.innerHTML = '<span class="elem-tag phys">FÍSICO</span>';
  }

  // Preview next attack intent
  G.enemy.nextAttack = selectEnemyAttack();
  showEnemyIntent();

  updateEnemyBar();
  updateEnemyStatusUI();

  const magicLabels = { guerrero:'💥 Golpe Brutal', mago:'🔮 Hechizo', cazador:'🏹 Flecha', sanador:'✨ Pulso Sagrado' };
  const magicBtn = document.getElementById('magic-btn');
  if (magicBtn) magicBtn.textContent = magicLabels[G.playerClass] || '✦ Habilidad';

  logCombat(`⚠ Combate iniciado contra ${G.enemy.name}`, 'log-info');
  if (pat.weakness) logCombat(`💡 Debilidad detectada: ${pat.weakness}`, 'log-info');

  // Indicador de nivel de amenaza relativo al jugador
  const budget = getEnemyStatBudget(G.enemy.maxHp >= G.maxHp * 1.5);
  const threatRatio = G.enemy.maxHp / budget.hpMax;
  let threatLabel = '';
  if (threatRatio < 0.6)       threatLabel = '🟢 Amenaza BAJA — puedes con esto';
  else if (threatRatio < 0.9)  threatLabel = '🟡 Amenaza MODERADA — pelea con cuidado';
  else if (threatRatio < 1.2)  threatLabel = '🟠 Amenaza ALTA — un error puede costarte';
  else                          threatLabel = '🔴 Amenaza PELIGROSA — considera retirarte';
  logCombat(threatLabel, 'log-info');

  // Show active allies in combat panel
  const allyRow = document.getElementById('ally-row');
  const allies = getActiveAllies();
  if (allies.length > 0 && allyRow) {
    allyRow.style.display = 'flex';
    allyRow.innerHTML = '<span style="font-family:\'JetBrains Mono\',monospace;font-size:0.58rem;color:var(--text3);letter-spacing:0.06em;align-self:center">EQUIPO:</span> ' +
      allies.map(a => {
        const isHealer = a.role && /cura|priest|sacerd|sana/i.test(a.role);
        const isMage   = a.role && /mago|hech|bruj|arcan/i.test(a.role);
        const cls = isHealer ? 'healer' : isMage ? 'mage' : '';
        return `<div class="ally-badge ${cls}"><span class="ally-avatar">${a.avatar||'👤'}</span>${a.name}</div>`;
      }).join('');
    logCombat(`👥 Equipo activo: ${allies.map(a=>a.name).join(', ')}`, 'log-info');
  } else if (allyRow) {
    allyRow.style.display = 'none';
  }

  const isBossZone = G.currentZone === 'trono_umbral' || (G.enemy.maxHp && G.enemy.maxHp >= 300);
  Music.setState(isBossZone ? 'combat_boss' : 'combat');
  updateCombatSkillButtons();
  updateTransformUI();
  updateCombatItemButtons();

  // Mostrar botón de inicio, ocultar acciones hasta que el jugador decida empezar
  document.getElementById('btn-start-combat').style.display = 'block';
  document.getElementById('combat-actions').style.display = 'none';
  document.getElementById('btn-open-combat-skills').disabled = true;
  logCombat('— Prepárate. Presiona INICIAR BATALLA cuando estés listo —', 'log-info');
}

export function getEnemyCooldown() {
  const pat = G.enemy?.pattern || 'default';
  return ENEMY_COOLDOWNS[pat] || 3200;
}

export function stopEnemyLoop() {
  if (G.enemyLoopTimer) { clearInterval(G.enemyLoopTimer); G.enemyLoopTimer = null; }
  clearAttackWarning();
}

export function startEnemyLoop() {
  stopEnemyLoop(); // limpiar cualquier loop previo
  const cd = getEnemyCooldown();

  G.enemyLoopTimer = setInterval(() => {
    if (!G.inCombat || !G.combatStarted || !G.enemy || G.enemy.hp <= 0) {
      stopEnemyLoop();
      return;
    }

    // Tick DOT y buffs de jugador (antes del golpe, como antes)
    tickCombatPassive();

    if (!G.enemy || G.enemy.hp <= 0) { stopEnemyLoop(); return; }

    // Slow: saltarse el ataque este ciclo
    if (G.enemy.slowTurns > 0) {
      G.enemy.slowTurns--;
      logCombat(`${G.enemy.name} se mueve despacio... (${G.enemy.slowTurns} restantes)`, 'log-miss');
      G.enemy.nextAttack = selectEnemyAttack();
      showEnemyIntent();
      updateCombatSkillButtons(); updateTransformUI(); updateCombatItemButtons(); updateUI(); updateEnemyStatusUI();
      return;
    }

    const atk = G.enemy.nextAttack || selectEnemyAttack();

    if (atk.type === 'defend' || atk.type === 'buff') {
      // Acciones sin daño: ejecutar sin advertencia
      executeEnemyAction(atk);
    } else {
      // Ataques con daño: mostrar advertencia primero
      showAttackWarning(atk, () => executeEnemyAction(atk));
    }

  }, cd);
}

export function tickCombatPassive() {
  if (!G.enemy) return;
  G.enemy.turnCount = (G.enemy.turnCount || 0) + 1;

  // DOT enemigo
  if (G.enemy.dot > 0) {
    G.enemy.hp = Math.max(0, G.enemy.hp - G.enemy.dot);
    logCombat(`☠ Veneno: ${G.enemy.name} pierde ${G.enemy.dot} HP`, 'log-dmg');
    if (G.enemy.dotTurns !== undefined) {
      G.enemy.dotTurns--;
      if (G.enemy.dotTurns <= 0) { G.enemy.dot = 0; delete G.enemy.dotTurns; }
    }
    updateEnemyBar(); updateEnemyStatusUI();
    if (G.enemy.hp <= 0) {
      stopEnemyLoop();
      logCombat(`☠ ${G.enemy.name} muere por envenenamiento!`, 'log-crit');
      flash('gold'); Music.setState('victory');
      addToBestiary(G.enemy);
      const _diffMult = Math.max(0.5, Math.min(2.0, G.enemy.maxHp / (getEnemyStatBudget(G.enemy.maxHp >= G.maxHp * 1.5).hpMax)));
      const xpReward = Math.floor((G.enemy.maxHp / 2 + roll(10, 25)) * _diffMult);
      gainXP(xpReward); checkBossSkillDrop();
      setTimeout(async () => {
        const msg = `El combate termina. ${G.enemy.name} muere envenenado.`;
        endCombat();
        try { await streamCombatTransition(msg); } catch(e) {}
      }, 800);
      return;
    }
  }

  // Buffs jugador
  if (G.buffStrTurns > 0) {
    G.buffStrTurns--;
    if (G.buffStrTurns === 0) { G.str -= 4; logCombat('Grito de Guerra termina. STR normal.', 'log-info'); }
  }
  if (G.buffDragonTurns > 0) {
    G.buffDragonTurns--;
    if (G.buffDragonTurns === 0) { G.buffDragon = false; logCombat('Furia Dracónica termina.', 'log-info'); }
  }

  // Tick cooldowns de habilidades
  Object.keys(G.skillCooldowns).forEach(id => {
    if (G.skillCooldowns[id] > 0) G.skillCooldowns[id]--;
  });
}

export function executeEnemyAction(atk) {
  if (!G.enemy || G.enemy.hp <= 0 || !G.inCombat) return;

  let baseDmg = Math.max(2, G.enemy.atk + roll(-2, 4));
  if (G.enemy.atkDown) baseDmg = Math.floor(baseDmg * (1 - G.enemy.atkDown));
  if (G.enemy.buffed)  { baseDmg = Math.floor(baseDmg * 1.3); G.enemy.buffed = false; }

  if (atk.type === 'defend') {
    const healAmt = Math.floor(G.enemy.maxHp * (atk.selfHeal || 0.05));
    G.enemy.hp = Math.min(G.enemy.maxHp, G.enemy.hp + healAmt);
    logCombat(`🛡 ${G.enemy.name} se defiende y recupera ${healAmt} HP`, 'log-info');
  } else if (atk.type === 'buff') {
    G.enemy.buffed = true;
    logCombat(`⬆ ${G.enemy.name} ${atk.name}: ¡se enfurece!`, 'log-info');
  } else {
    const dmgMult = atk.dmgMult || 1.0;
    const numHits = atk.hits || 1;

    // Limpiar estado visual de los botones
    const defendBtn = document.getElementById('btn-defend');
    const dodgeBtn  = document.getElementById('btn-dodge');
    if (defendBtn) defendBtn.classList.remove('parry-window', 'holding');
    if (dodgeBtn)  dodgeBtn.classList.remove('parry-window');

    // Capturar resultados y resetear para el próximo ataque
    const parry = G.parryResult;
    const dodge = G.dodgeResult;
    G.parryResult = 'none';
    G.dodgeResult = 'none';
    G.defending   = false;

    // ESQUIVA PERFECTA — 0 daño, en ventana
    if (dodge === 'perfect') {
      logCombat(`💨 ¡Esquivaste ${atk.name} por completo!`, 'log-miss');
      return;
    }

    // PARRY PERFECTO — 0 daño + contraataque + posible stun
    if (parry === 'perfect') {
      logCombat(`🛡 ¡PARRY! Contraatacas a ${G.enemy.name}!`, 'log-crit');
      const eqB = getEquipBonuses();
      const counterDmg = roll(
        Math.floor((G.str + eqB.str) * 0.3),
        Math.floor((G.str + eqB.str) * 0.5)
      );
      G.enemy.hp = Math.max(0, G.enemy.hp - counterDmg);
      logCombat(`⚡ Contraataque: ${counterDmg} daño a ${G.enemy.name}`, 'log-crit');
      const stunChance = 0.4 + (G.agi - 10) * 0.02;
      if (Math.random() < stunChance) {
        G.enemy.slowTurns = (G.enemy.slowTurns || 0) + 1;
        logCombat(`${G.enemy.name} queda aturdido!`, 'log-info');
        stunEnemyAvatar();
      }
      spawnDamageNumber(`⚡${counterDmg}`, 'crit');
      hitEnemyAvatar();
      Music.sfx('crit');
      updateEnemyBar(); updateEnemyStatusUI();
      return;
    }

    // dodge === 'normal' ya no existe — esquiva solo cuenta si fue en ventana (perfect)

    if (G.evasionActive && Math.random() < 0.80) {
      G.evasionActive = false;
      logCombat(`Velo de Sombras: esquivaste ${atk.name} de ${G.enemy.name}!`, 'log-miss');
    } else {
      G.evasionActive = false;
      const evade = Math.random() < 0.08 + (G.agi - 10) * 0.01;
      if (evade) {
        logCombat(`Esquivaste ${atk.name} de ${G.enemy.name}!`, 'log-miss');
      } else {
        let totalDmg = 0;
        for (let h = 0; h < numHits; h++) {
          let dmg = Math.floor(baseDmg * dmgMult);
          if (parry === 'hold')    dmg = Math.floor(dmg * 0.4);
          if (G.barrierActive) { dmg = Math.floor(dmg * 0.30); G.barrierActive = false; }
          if (G.shieldActive)  { dmg = 0; G.shieldActive = false; logCombat('Escudo Arcano absorbe el ataque!', 'log-info'); }
          totalDmg += dmg;
        }
        if (totalDmg > 0) {
          // Aplicar pasiva de recibir daño
          const dmgRef = { value: totalDmg };
          const fullDodge = applyPassiveOnHit(dmgRef);
          if (fullDodge) return; // asesino esquivó
          totalDmg = dmgRef.value;
        }
        if (totalDmg > 0) {
          G.hp = Math.max(0, G.hp - totalDmg);
          const hitText     = numHits > 1 ? ` (${numHits} golpes)` : '';
          const chargedText = atk.chargeMsg ? ' ¡ATAQUE CARGADO!' : '';
          const blockText   = parry === 'hold' ? ' (bloqueado)' : '';
          logCombat(`${G.enemy.name} usa ${atk.name}: ${totalDmg} daño${hitText}${chargedText}${blockText}`,
            atk.chargeMsg ? 'log-crit' : 'log-dmg');
          spawnDamageNumber(parry === 'hold' ? `🛡${totalDmg}` : `-${totalDmg}`, atk.chargeMsg ? 'crit' : 'dmg');
          shakePanel();
          Music.sfx(atk.chargeMsg ? 'crit' : 'hit');
          flash('red');
        }
        if (atk.effect === 'slow') logCombat('¡El frío te ralentiza!', 'log-info');
        if (atk.effect === 'curse' && !G.statusEffects.includes('Maldito')) {
          G.statusEffects.push('Maldito');
          logCombat('¡Has sido maldecido!', 'log-dmg');
        }
        if (atk.selfHeal && totalDmg > 0) {
          const eheal = Math.floor(totalDmg * atk.selfHeal);
          G.enemy.hp = Math.min(G.enemy.maxHp, G.enemy.hp + eheal);
          logCombat(`${G.enemy.name} drena ${eheal} HP`, 'log-info');
        }
      }
    }
  }

  // Próximo ataque (enrage en HP bajo)
  G.enemy.nextAttack = selectEnemyAttack();
  if (G.enemy.hp < G.enemy.maxHp * 0.3 && G.enemy.turnCount > 3) {
    const heavyAttacks = getEnemyPattern().attacks.filter(a => a.dmgMult >= 1.5);
    if (heavyAttacks.length > 0 && Math.random() < 0.5)
      G.enemy.nextAttack = heavyAttacks[Math.floor(Math.random() * heavyAttacks.length)];
  }
  showEnemyIntent();

  // Aliados atacan después del enemigo
  allyAttackPhase(() => {});

  updateEnemyBar(); updateEnemyStatusUI();
  updateCombatSkillButtons(); updateTransformUI(); updateCombatItemButtons();
  updateUI();

  if (G.hp <= 0) {
    G.hp = 0;
    logCombat('Has caído en combate...', 'log-dmg');
    const defeatedBy = G.enemy?.name || 'el enemigo';
    if (G.storyId === 'aistair') {
      triggerAistairDeath(defeatedBy);
    } else {
      stopEnemyLoop();
      G.statusEffects = ['Caído'];
      endCombat();
      Music.setState('death');
      addSystem(`${defeatedBy} te vence. Pero algo en ti se niega a apagarse...`);
      setQuickActions(['Levantarme con lo que queda', 'Invocar poder desesperado', 'Negociar o rendirme']);
      updateUI();
    }
  }
}

export function triggerAistairDeath(defeatedBy) {
  stopEnemyLoop();
  endCombat();

  G.loopCount = (G.loopCount || 0) + 1;
  G.scars = (G.scars || 0) + 1;

  // Guardar memoria de la muerte
  const deathMemory = `Muerte #${G.loopCount}: caído ante ${defeatedBy} en "${G.scene || G.currentZone}".`;
  if (!G.loopMemories) G.loopMemories = [];
  G.loopMemories.push(deathMemory);

  // Restaurar checkpoint
  const cp = G.aistairCheckpoint;
  if (cp) {
    G.hp        = cp.hp;
    G.maxHp     = cp.maxHp;
    G.mp        = cp.mp;
    G.maxMp     = cp.maxMp;
    G.str       = cp.str;
    G.mag       = cp.mag;
    G.agi       = cp.agi;
    G.vit       = cp.vit;
    G.gold      = cp.gold;
    G.level     = cp.level;
    G.xp        = cp.xp;
    G.xpNext    = cp.xpNext;
    G.inventory = JSON.parse(JSON.stringify(cp.inventory));
    G.equipment = JSON.parse(JSON.stringify(cp.equipment));
    G.skills    = JSON.parse(JSON.stringify(cp.skills));
    G.scene     = cp.scene;
    G.currentZone = cp.currentZone;
    G.discoveredZones = JSON.parse(JSON.stringify(cp.discoveredZones));
  } else {
    // fallback: restaurar solo HP/MP
    G.hp = G.maxHp;
    G.mp = G.maxMp;
  }

  G.statusEffects = ['Consciente'];
  G.inCombat = false;
  G.enemy = null;

  Music.setState('death');
  flash('crimson');
  updateUI();
  renderMiniMap();

  // Texto de muerte progresivo según número de muertes
  const deathNum = G.loopCount;
  let deathText;

  if (deathNum === 1) {
    // Primera muerte — shock total, incredulidad, trauma agudo
    deathText =
`💀 [MUERTE #1 — PRIMERA VEZ]

El dolor es obsceno. No lo esperabas así — no tan real, no tan total. Cada nervio grita al mismo tiempo y luego nada. Un vacío que no tiene nombre.

No entiendes qué pasó. Tu mente busca lógica donde no hay ninguna. *Morí. Acabo de morir.* Las palabras no encajan.

Y entonces vuelves. El mismo lugar. El mismo aire. El mismo suelo bajo tus pies.

Tu corazón golpea demasiado rápido. Tus manos tiemblan. Hay algo húmedo en tus ojos y no sabes si es miedo o alivio o las dos cosas al mismo tiempo.

La cicatriz en tu piel es real. Eso significa que también lo fue la muerte.

${defeatedBy} te mató. Y Aistair te devolvió. Por ahora.`;

  } else if (deathNum === 2) {
    // Segunda muerte — la realidad se asienta, aparece el miedo real
    deathText =
`💀 [MUERTE #2]

Esta vez lo viste venir. Eso lo hace peor.

El dolor llega igual — idéntico al primero, como si el dungeon lo hubiera guardado exactamente para repetírtelo. Y en ese segundo antes de la oscuridad te das cuenta: *esto va a seguir pasando*.

No es un accidente. No es mala suerte. Este lugar está diseñado para matarte.

Vuelves con la misma cicatriz nueva, pero algo más frío ahora. El temblor en las manos tarda más en irse. Cuando inspiras, el aire tiene un sabor diferente — como si tu cuerpo ya supiera que puede morir y no se lo hubiera perdonado todavía.

${defeatedBy} lo hizo de nuevo. Ahora sabes que puede.`;

  } else if (deathNum === 3) {
    // Tercera muerte — rabia mezclada con desesperación
    deathText =
`💀 [MUERTE #3]

*Otra vez.*

La oscuridad llega como un viejo conocido que odias. El dolor ya no te sorprende — pero eso no lo hace más soportable. Solo lo hace más insultante.

Cuando vuelves, lo primero que sientes es rabia. No miedo — rabia. Contra ${defeatedBy}, contra Aistair, contra todo este sistema absurdo que te mata y te devuelve y te mata de nuevo como si fuera un experimento.

Tres cicatrices. Tres veces que este lugar abrió tu cuerpo y lo cerró de nuevo. ¿Para qué? ¿Para que sigas intentándolo? ¿Para que *aprendas*?

Tu mandíbula está apretada. Tus puños también. El temblor que sientes ahora no es miedo.

Es que no sabes cómo canalizar la furia de haber muerto tres veces y seguir de pie.`;

  } else if (deathNum <= 6) {
    // Muertes 4-6 — adaptación forzada, disociación creciente
    const frases = [
      `Ya perdiste la cuenta de cuánto dolor es demasiado. El umbral se movió solo.`,
      `Tu mente hace algo extraño: separa el "tú que muere" del "tú que vuelve". No sabes si es resiliencia o disociación.`,
      `La oscuridad ya no dura lo mismo. O eso te parece. Quizás tu cerebro aprendió a recortarla.`,
    ];
    const frase = frases[(deathNum - 4) % frases.length];
    deathText =
`💀 [MUERTE #${deathNum}]

El dolor llega. Luego la oscuridad. Luego vuelves.

${frase}

${deathNum} cicatrices. Cada una es una lección que costó todo lo que tenías en ese momento. Algunas las recuerdas con claridad quirúrgica. Otras ya se mezclan.

Lo que sí recuerdas siempre: cómo te mató ${defeatedBy}. Ese detalle no se borra.

Respiras hondo. Te revisas las manos — ya no tiemblan tanto. Eso no es valentía. Es que el sistema nervioso aprende a normalizar cosas que no deberían normalizarse.

Sigues de pie. Por ahora es suficiente.`;

  } else if (deathNum <= 12) {
    // Muertes 7-12 — calma inquietante, profesionalización del trauma
    deathText =
`💀 [MUERTE #${deathNum}]

Vuelves.

No hay más que decir sobre eso. El proceso ya no merece descripción — es mecánico, como respirar o parpadear, excepto que duele y que te mata primero.

Muerte #${deathNum}. ${G.scars} cicatrices.

Lo que te llama la atención ahora no es el dolor ni la oscuridad. Es lo rápido que analizas la situación al volver: *¿Qué hice mal? ¿Cuándo fue el error? ¿Cómo lo evito la próxima vez?*

En algún punto entre la segunda y la décima muerte, tu cerebro dejó de procesar esto como trauma y empezó a procesarlo como datos.

No sabes si eso es adaptación o si es que algo se rompió en el proceso.

${defeatedBy} encontró el hueco. Ahora tú también lo conoces.`;

  } else {
    // 13+ muertes — veterano endurecido, resignación serena
    deathText =
`💀 [MUERTE #${deathNum}]

Vuelves.

Como siempre.

${G.scars} cicatrices. Cada una tiene nombre, lugar, causa. Las llevas como un mapa de todo lo que este dungeon te ha enseñado al precio más caro posible.

${defeatedBy} te mató. Añadido al inventario mental.

No hay temblor. No hay rabia. No hay disociación. Solo el sonido de tus pasos volviendo a empezar, y la certeza tranquila — casi clínica — de que esta vez vas a hacerlo diferente.

Aistair lleva la cuenta. Tú también. Ya no os sorprendéis el uno al otro.`;
  }

  addStory(deathText, 'dramatic');
  addSystem(`⛓️ Muerte #${G.loopCount} | Caído ante: ${defeatedBy} | Cicatrices: ${G.scars} | Checkpoint restaurado.`);

  // Quick actions progresivas según estado emocional
  let deathActions;
  if (deathNum === 1) {
    deathActions = ['Revisar mis manos — siguen temblando', 'Procesarlo todo. ¿Qué acaba de pasar?', 'Tocar la cicatriz nueva'];
  } else if (deathNum === 2) {
    deathActions = ['Calmarme antes de moverme', 'Analizar qué salió mal esta vez', 'Mantenerme alerta — no confiarme'];
  } else if (deathNum <= 4) {
    deathActions = ['Canalizarla rabia en algo útil', 'Estudiar cómo ataca antes de acercarme', 'Buscar otra ruta'];
  } else if (deathNum <= 9) {
    deathActions = ['Analizar el patrón de ataque', 'Probar una táctica diferente', 'Observar el entorno'];
  } else {
    deathActions = ['Ejecutar', 'Estudiar el patrón', 'Esperar el momento correcto'];
  }
  setQuickActions(deathActions);
  setTimeout(() => Music.updateAmbientMusic(G.currentZone, G.timeOfDay, G.weather), 1500);
}

export function beginBattle() {
  if (!G.inCombat || !G.enemy) return;
  G.combatStarted = true;

  // Ocultar botón de inicio y mostrar acciones
  const startBtn = document.getElementById('btn-start-combat');
  if (startBtn) startBtn.style.display = 'none';
  const actionsEl = document.getElementById('combat-actions');
  if (actionsEl) actionsEl.style.display = 'grid';

  // Habilitar botón de habilidades
  const skillsBtn = document.getElementById('btn-open-combat-skills');
  if (skillsBtn) skillsBtn.disabled = false;

  // Resetear pasivas de clase al iniciar batalla
  G.passive.firstAttackUsed = false;
  G.passive.shadowEvasionReady = false;
  G.passive.lifeStealProc = false;

  // Aplicar efectos de equipo
  applyEquipEffects();

  // Programar primer movimiento del enemigo
  G.enemy.nextAttack = selectEnemyAttack();
  showEnemyIntent();

  // Arrancar el loop del enemigo
  startEnemyLoop();

  logCombat('⚔ ¡La batalla comienza!', 'log-info');
  Music.setState('combat');
  updateCombatSkillButtons();
  updateTransformUI();
  updateCombatItemButtons();
  updateUI();
}

export function applyPassiveOnAttack(dmg, isCrit, isMagic) {
  const cls = G.playerClass;

  // CAZADOR — Primer Golpe: primer ataque del combate siempre crítico
  // (se aplica ANTES del cálculo, ver ataque básico)

  // SANADOR — Robo Vital: cada ataque recupera 8% del daño como HP
  if (cls === 'sanador' && dmg > 0) {
    const steal = Math.max(1, Math.floor(dmg * 0.08));
    G.hp = Math.min(G.maxHp, G.hp + steal);
    logCombat(`💚 Robo Vital: +${steal} HP`, 'log-heal');
    spawnDamageNumber(`+${steal}`, 'heal');
  }

  // MAGO — Reacción Arcana: crítico mágico aplica estado aleatorio
  if (cls === 'mago' && isCrit && isMagic) {
    const states = [
      { name:'Quemado',      apply: () => { if (!G.enemy.dot) G.enemy.dot = 0; G.enemy.dot += 10; } },
      { name:'Ralentizado',  apply: () => { G.enemy.slowTurns = (G.enemy.slowTurns||0) + 2; } },
      { name:'Aturdido',     apply: () => { G.enemy.stunned = true; } },
    ];
    const picked = states[Math.floor(Math.random() * states.length)];
    picked.apply();
    logCombat(`✨ Reacción Arcana: ${G.enemy.name} queda ${picked.name}!`, 'log-info');
    flash('gold');
  }

  // NIGROMANTE — Drenaje Eterno: +30% daño si enemigo tiene estados negativos
  // (se aplica ANTES del cálculo en el multiplicador, ver abajo)

  // ASESINO — Sombra Perpetua: si esquivó antes, buff listo — se consume aquí
  if (cls === 'asesino' && G.passive.shadowEvasionReady && dmg > 0) {
    const bonus = Math.floor(dmg * 0.60);
    G.enemy.hp = Math.max(0, G.enemy.hp - bonus);
    G.passive.shadowEvasionReady = false;
    logCombat(`🌑 Sombra Perpetua: +${bonus} daño extra (post-esquive)!`, 'log-crit');
    spawnDamageNumber(`🌑+${bonus}`, 'crit');
    flash('gold');
  }

  updateUI();
}

export function applyPassiveOnHit(dmgRef) {
  const cls = G.playerClass;

  // GUERRERO — Bloqueo: 20% de reducir daño 50%
  if (cls === 'guerrero' && Math.random() < 0.20) {
    dmgRef.value = Math.floor(dmgRef.value * 0.50);
    logCombat(`🛡️ Bloqueo! Daño reducido a la mitad (${dmgRef.value})`, 'log-info');
    spawnDamageNumber('🛡️BLOCK', 'heal');
    flash('heal');
  }

  // PALADÍN — Aura Sagrada: inmune a Maldito
  if (cls === 'paladin') {
    G.statusEffects = G.statusEffects.filter(s => s !== 'Maldito');
    // Los estados se reducen 1 turno extra (manejado en tick de estados)
  }

  // ASESINO — Sombra Perpetua: 15% de evasión extra
  if (cls === 'asesino' && Math.random() < 0.15) {
    dmgRef.value = 0;
    G.passive.shadowEvasionReady = true;
    logCombat(`🌑 Sombra Perpetua: ¡Esquivaste! Próximo ataque +60% daño`, 'log-miss');
    spawnDamageNumber('DODGE 🌑', 'miss');
    return true; // indica esquive total
  }

  return false;
}

export function getNigroBonus() {
  if (G.playerClass !== 'nigromante') return 1.0;
  const hasNegative = G.enemy && (
    G.enemy.dot > 0 ||
    G.statusEffects?.includes('Maldito') ||
    G.enemy.cursed
  );
  return hasNegative ? 1.30 : 1.0;
}

export function getCazadorFirstStrike() {
  if (G.playerClass !== 'cazador') return false;
  if (!G.passive.firstAttackUsed) {
    G.passive.firstAttackUsed = true;
    return true; // forzar crítico
  }
  return false;
}

export function endCombat() {
  stopEnemyLoop();
  // Limpiar cooldown de transformación
  if (_transformCdTimer) { clearTimeout(_transformCdTimer); _transformCdTimer = null; }
  document.querySelectorAll('.btn-transform').forEach(btn => {
    btn.classList.remove('transform-cd-locked','transform-cd','transform-cd-shrink');
  });
  G.inCombat      = false;
  G.combatStarted = false;
  G.parryWindow   = false;
  G.parryResult   = 'none';
  G.dodgeResult   = 'none';
  G.defending     = false;
  G.enemy         = null;
  G.lastTurnWasCombat = true;

  // Re-habilitar todos los botones de acción y limpiar cooldown bars
  ['btn-attack','magic-btn','btn-defend','btn-heal','btn-dodge'].forEach(id => {
    const b = document.getElementById(id);
    if (b) { b.disabled = false; b.classList.remove('parry-window','holding'); }
  });
  ['cd-attack','cd-magic','cd-defend','cd-heal','cd-dodge'].forEach(id => {
    const b = document.getElementById(id);
    if (b) { b.style.transition = 'none'; b.style.width = '0%'; }
  });

  document.getElementById('combat-panel').classList.remove('active');
  // Resetear toggle narrativa via función centralizada
  hideCombatToggleBar();
  document.getElementById('enemy-intent').style.display = 'none';
  document.getElementById('btn-start-combat').style.display = 'none';
  document.getElementById('combat-actions').style.display = 'none';
  document.getElementById('player-input').placeholder = '¿Qué haces? Escribe en primera persona...';
  document.getElementById('send-btn').disabled = false;
  // Limpiar cooldown de items y re-habilitar botones fuera de combate
  if (_itemOutCdTimer) { clearTimeout(_itemOutCdTimer); _itemOutCdTimer = null; }
  _itemOutCdId = null;
  updateSidebarConsumables();
  setTimeout(() => Music.updateAmbientMusic(G.currentZone, G.timeOfDay, G.weather), 500);
}

export function roll(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function useSkill(skillId) {
  if (!G.inCombat || !G.enemy || G.isLoading) return;
  const sk = G.skills.find(s => s.id === skillId);
  if (!sk) return;
  if ((G.skillCooldowns[sk.id] || 0) > 0) { logCombat(`${sk.name} en recarga...`, 'log-miss'); return; }
  if (G.mp < sk.mp) { logCombat(`Sin MP para ${sk.name}`, 'log-miss'); return; }

  G.mp -= sk.mp;
  G.defending = false;
  let playerDmg = 0;
  let isCrit = false;
  let skipEnemyTurn = false;

  const baseAtk = sk.type === 'mag' ? G.mag : G.str;

  if (sk.type === 'atk' || sk.type === 'mag') {
    isCrit = Math.random() < 0.18;
    playerDmg = Math.floor(roll(baseAtk, baseAtk + 6) * sk.power);
    if (G.buffDmgUp) { playerDmg = Math.floor(playerDmg * 1.8); G.buffDmgUp = false; }
    if (G.buffDragon) playerDmg = Math.floor(playerDmg * 1.5);
    if (isCrit) playerDmg = Math.floor(playerDmg * 1.7);
    G.enemy.hp = Math.max(0, G.enemy.hp - playerDmg);
    logCombat(isCrit ? `⚡ CRÍTICO! ${sk.icon} ${sk.name}: ${playerDmg} daño` : `${sk.icon} ${sk.name}: ${playerDmg} daño`,
      isCrit ? 'log-crit' : 'log-dmg');
    Music.sfx(isCrit ? 'crit' : sk.type === 'mag' ? 'magic' : 'attack');
    if (isCrit) flash('gold');

    // Effects
    if (sk.effect === 'poison' && Math.random() < 0.5) {
      if (!G.enemy.dot) G.enemy.dot = 0;
      G.enemy.dot += 8;
      logCombat(`${G.enemy.name} queda envenenado! (-8HP/turno)`, 'log-info');
    }
    if (sk.effect === 'lifesteal') {
      const heal = 12; G.hp = Math.min(G.maxHp, G.hp + heal);
      logCombat(`♥ Absorbes ${heal} HP`, 'log-heal'); Music.sfx('heal');
    }
    if (sk.effect === 'slow') {
      G.enemy.slowTurns = 2;
      logCombat(`${G.enemy.name} se mueve más lento (2 turnos)`, 'log-info');
    }

  } else if (sk.type === 'atk2') { // torbellino: 2 hits
    for (let i = 0; i < 2; i++) {
      let d = Math.floor(roll(G.str, G.str + 4) * sk.power);
      if (G.buffDragon) d = Math.floor(d * 1.5);
      G.enemy.hp = Math.max(0, G.enemy.hp - d);
      playerDmg += d;
    }
    logCombat(`${sk.icon} ${sk.name}: 2 golpes → ${playerDmg} daño total`, 'log-dmg');
    Music.sfx('attack');

  } else if (sk.type === 'multi') { // lluvia de flechas: 3 hits
    for (let i = 0; i < 3; i++) {
      let d = Math.floor(roll(G.str, G.str + 4) * sk.power);
      G.enemy.hp = Math.max(0, G.enemy.hp - d);
      playerDmg += d;
    }
    logCombat(`${sk.icon} ${sk.name}: 3 impactos → ${playerDmg} daño total`, 'log-dmg');
    Music.sfx('attack');

  } else if (sk.type === 'exec') { // ejecución
    if (G.enemy.hp / G.enemy.maxHp < 0.35) {
      playerDmg = Math.floor(roll(G.str, G.str + 8) * sk.power);
      G.enemy.hp = Math.max(0, G.enemy.hp - playerDmg);
      logCombat(`${sk.icon} ${sk.name}: ${playerDmg} daño BRUTAL! (enemigo débil)`, 'log-crit');
      flash('gold'); Music.sfx('crit');
    } else {
      playerDmg = Math.floor(roll(G.str, G.str + 4) * 1.2);
      G.enemy.hp = Math.max(0, G.enemy.hp - playerDmg);
      logCombat(`${sk.icon} ${sk.name}: ${playerDmg} daño (enemigo aún fuerte)`, 'log-dmg');
      Music.sfx('attack');
    }

  } else if (sk.type === 'crit') { // tiro mortal
    isCrit = true;
    playerDmg = Math.floor(roll(G.str, G.str + 6) * sk.power);
    G.enemy.hp = Math.max(0, G.enemy.hp - playerDmg);
    logCombat(`${sk.icon} ${sk.name}: CRÍTICO GARANTIZADO → ${playerDmg} daño!`, 'log-crit');
    flash('gold'); Music.sfx('crit');

  } else if (sk.type === 'heal') { // cura mayor
    const healAmt = Math.floor(G.maxHp * 0.50);
    G.hp = Math.min(G.maxHp, G.hp + healAmt);
    logCombat(`${sk.icon} ${sk.name}: +${healAmt} HP`, 'log-heal');
    Music.sfx('heal');

  } else if (sk.type === 'buff') {
    if (sk.effect === 'str_up') {
      G.str += 4; G.buffStrTurns = 3;
      logCombat(`${sk.icon} ${sk.name}: STR +4 por 3 turnos`, 'log-info');
    } else if (sk.effect === 'dmg_up') {
      G.buffDmgUp = true;
      logCombat(`${sk.icon} ${sk.name}: próximo ataque x1.8`, 'log-info');
    } else if (sk.effect === 'dragonrage') {
      G.buffDragon = true; G.buffDragonTurns = 2;
      logCombat(`${sk.icon} ${sk.name}: STR+MAG x1.5 por 2 turnos! 🐉`, 'log-crit');
      flash('gold');
    }
    skipEnemyTurn = false;

  } else if (sk.type === 'shield') {
    G.shieldActive = true; skipEnemyTurn = false;
    logCombat(`${sk.icon} ${sk.name}: próximo ataque absorbido`, 'log-info');

  } else if (sk.type === 'barrier') {
    G.barrierActive = true; skipEnemyTurn = false;
    logCombat(`${sk.icon} ${sk.name}: daño reducido 70% este turno`, 'log-info');

  } else if (sk.type === 'evasion') {
    G.evasionActive = true; skipEnemyTurn = false;
    logCombat(`${sk.icon} ${sk.name}: 80% evasión próximo turno`, 'log-info');

  } else if (sk.type === 'debuff') {
    if (sk.effect === 'atk_down') {
      G.enemy.atkDown = 0.4;
      logCombat(`${sk.icon} ${sk.name}: ATK de ${G.enemy.name} -40%! 👁️`, 'log-info');
    }
  } else if (sk.type === 'dot') {
    if (sk.effect === 'poison_strong') {
      G.enemy.dot = (G.enemy.dot || 0) + 15; G.enemy.dotTurns = 3;
      logCombat(`${sk.icon} ${sk.name}: ${G.enemy.name} gravemente envenenado! (-15HP/turno)`, 'log-info');
    }
  } else if (sk.type === 'atk' && sk.id === 'abrazo_muerte') {
    // special: costs 15% own HP
    const selfDmg = Math.floor(G.maxHp * 0.15);
    G.hp = Math.max(1, G.hp - selfDmg);
    playerDmg = Math.floor(roll(G.str + G.mag, G.str + G.mag + 8) * sk.power);
    G.enemy.hp = Math.max(0, G.enemy.hp - playerDmg);
    logCombat(`${sk.icon} ${sk.name}: ${playerDmg} daño! (costó ${selfDmg} HP propio)`, 'log-crit');
    flash('gold');
  }

  // Cooldowns
  const cooldowns = { g2:2, g3:3, g4:3, m2:2, m3:3, m4:4, c2:2, c3:2, c4:3,
    s2:2, s3:3, rugido_abismo:3, velo_sombras:2, marca_cazado:2, furia_draconica:4,
    veneno_antiguo:3, llama_eterna:3, abrazo_muerte:4 };
  if (cooldowns[sk.id]) G.skillCooldowns[sk.id] = cooldowns[sk.id];

  updateEnemyBar();
  updateUI();

  if (G.enemy.hp <= 0) {
    logCombat(`✦ ${G.enemy.name} ha sido derrotado!`, 'log-crit');
    flash('gold'); Music.setState('victory'); Music.sfx('crit');
    addToBestiary(G.enemy);
    const budget = getEnemyStatBudget(G.enemy.maxHp >= G.maxHp * 1.5);
    const difficultyMult = Math.max(0.5, Math.min(2.0, G.enemy.maxHp / budget.hpMax));
    const xpReward = Math.floor((G.enemy.maxHp / 2 + roll(10, 25)) * difficultyMult);
    gainXP(xpReward);
    // Check world skill drop
    checkBossSkillDrop();
    setTimeout(async () => {
      const msg = `El combate termina. Derroto a ${G.enemy.name}.`;
      endCombat();
      try { await streamCombatTransition(msg); } catch(e) {}
    }, 800);
    return;
  }
  // El loop del enemigo (startEnemyLoop) maneja el turno automáticamente
}

export function checkBossSkillDrop() {
  if (!G.enemy) return;
  // Boss = high HP enemy gets a skill drop chance
  const isBoss = G.enemy.maxHp >= 150;
  const worldSkillKeys = Object.keys(WORLD_SKILLS_POOL);
  const notOwned = worldSkillKeys.filter(k => !G.skills.find(s => s.id === k));
  if (notOwned.length === 0) return;
  const dropChance = isBoss ? 0.65 : 0.15;
  if (Math.random() < dropChance) {
    const picked = notOwned[Math.floor(Math.random() * notOwned.length)];
    setTimeout(() => learnWorldSkill(picked), 1200);
  }
}

export function playerActionCooldown(action) {
  const ms  = PLAYER_COOLDOWNS[action] || 1200;
  const btn = document.getElementById(ACTION_BTN_MAP[action]);
  const bar = document.getElementById(ACTION_BAR_MAP[action]);
  if (!btn || !bar) return;

  btn.disabled = true;

  // Animar barra: llena → vacía en ms
  bar.style.transition = 'none';
  bar.style.width = '100%';
  bar.getBoundingClientRect();
  bar.style.transition = `width ${ms}ms linear`;
  bar.style.width = '0%';

  setTimeout(() => {
    if (G.inCombat) btn.disabled = false;
    bar.style.transition = 'none';
    bar.style.width = '0%';
  }, ms);
}

export function combatAction(action) {
  if (!G.inCombat || !G.enemy || G.isLoading || !G.combatStarted) return;

  // Verificar que el botón no esté en cooldown
  const btnId = ACTION_BTN_MAP[action];
  const btn   = btnId ? document.getElementById(btnId) : null;
  if (btn && btn.disabled) return;

  // Activar cooldown del jugador para esta acción
  playerActionCooldown(action);

  G.defending = false;
  let playerDmg = 0, mpCost = 0, healAmt = 0;
  let isCrit = false;
  const eqB = getEquipBonuses();

  if (action === 'attack') {
    const effectiveStr = G.str + eqB.str;
    // Cazador — Primer Golpe: primer ataque del combate es siempre crítico
    const forceCrit = getCazadorFirstStrike();
    if (forceCrit) logCombat(`🎯 ¡Primer Golpe! Crítico garantizado`, 'log-info');
    const eqFx = getEquipEffects();
    isCrit = forceCrit || Math.random() < 0.15 + (G.agi + eqB.agi - 10) * 0.01 + eqFx.critBonus;
    playerDmg = roll(effectiveStr, effectiveStr + 6) + Math.floor(effectiveStr / 3);
    // Nigromante — Drenaje Eterno
    playerDmg = Math.floor(playerDmg * getNigroBonus());
    if (isCrit) playerDmg = Math.floor(playerDmg * 1.8);
    const miss = Math.random() < 0.05;
    if (miss) { logCombat('Fallaste el ataque...', 'log-miss'); spawnDamageNumber('miss', 'miss'); }
    else {
      G.enemy.hp = Math.max(0, G.enemy.hp - playerDmg);
      logCombat(isCrit ? `⚡ CRÍTICO! ${playerDmg} daño a ${G.enemy.name}` : `⚔ ${playerDmg} daño a ${G.enemy.name}`,
        isCrit ? 'log-crit' : 'log-dmg');
      spawnDamageNumber(isCrit ? `⚡${playerDmg}` : `-${playerDmg}`, isCrit ? 'crit' : 'dmg');
      hitEnemyAvatar();
      Music.sfx(isCrit?'crit':'attack'); if (isCrit) flash('gold');
      applyPassiveOnAttack(playerDmg, isCrit, false);
    }
  } else if (action === 'magic') {
    mpCost = G.playerClass === 'mago' ? 15 : G.playerClass === 'sanador' ? 12 : 10;
    if (G.mp < mpCost) { logCombat('Sin MP suficiente', 'log-miss'); return; }
    G.mp -= mpCost;
    const magMult = G.playerClass === 'mago' ? 2.2 : G.playerClass === 'sanador' ? 1.8 : 1.5;
    isCrit = Math.random() < 0.12 + (G.mag - 10) * 0.012;
    playerDmg = Math.floor(roll(G.mag, G.mag + 5) * magMult);
    playerDmg = Math.floor(playerDmg * getNigroBonus());
    if (isCrit) playerDmg = Math.floor(playerDmg * 1.7);
    G.enemy.hp = Math.max(0, G.enemy.hp - playerDmg);
    logCombat(isCrit ? `✨ CRÍTICO MÁGICO! ${playerDmg} daño` : `✦ Habilidad: ${playerDmg} daño mágico`,
      isCrit ? 'log-crit' : 'log-dmg');
    spawnDamageNumber(isCrit ? `✨${playerDmg}` : `-${playerDmg}`, isCrit ? 'crit' : 'dmg');
    hitEnemyAvatar();
    Music.sfx(isCrit?'crit':'magic'); if (isCrit) flash('gold');
    applyPassiveOnAttack(playerDmg, isCrit, true);
  } else if (action === 'heal') {
    mpCost = 20;
    if (G.mp < mpCost) { logCombat('Sin MP para curar', 'log-miss'); return; }
    G.mp -= mpCost;
    healAmt = roll(G.vit, G.vit + G.mag);
    if (G.playerClass === 'sanador') healAmt = Math.floor(healAmt * 1.8);
    G.hp = Math.min(G.maxHp, G.hp + healAmt);
    logCombat(`♥ Te curas ${healAmt} HP`, 'log-heal');
    spawnDamageNumber(`+${healAmt}`, 'heal');
    flash('heal');
    Music.sfx('heal');
  } else if (action === 'defend') {
    if (!G.parryWindow) {
      // Fuera de ventana — defensa inútil, feedback visual
      logCombat('🛡 No hay ataque que defender ahora.', 'log-info');
      const db = document.getElementById('btn-defend');
      if (db) { db.style.opacity = '0.4'; setTimeout(() => { if(db) db.style.opacity = ''; }, 400); }
      return;
    }
    // Demasiado temprano — primeros 40% de la ventana
    const elapsed = Date.now() - (G.parryWindowStart || 0);
    if (elapsed < WARNING_DURATION * 0.40) {
      logCombat('🛡 Demasiado pronto — espera el momento exacto.', 'log-miss');
      const db = document.getElementById('btn-defend');
      if (db) { db.style.opacity = '0.4'; setTimeout(() => { if(db) db.style.opacity = ''; }, 500); }
      return;
    }
    // PARRY/BLOQUEO — solo válido en el último 60% de la ventana
    G.parryResult = 'perfect';
    G.defending   = false;
    logCombat('⚡ ¡PARRY PERFECTO! Contraataque listo...', 'log-crit');
    flashParry();
    Music.sfx('crit');
    const db = document.getElementById('btn-defend');
    if (db) { db.classList.remove('parry-window'); db.classList.add('holding'); }
    setTimeout(() => { const db2 = document.getElementById('btn-defend'); if (db2) db2.classList.remove('holding'); }, 600);
    return;
  } else if (action === 'dodge') {
    if (!G.parryWindow) {
      // Fuera de ventana — esquiva inútil, feedback visual
      logCombat('💨 No hay ataque que esquivar ahora.', 'log-info');
      const dg = document.getElementById('btn-dodge');
      if (dg) { dg.style.opacity = '0.4'; setTimeout(() => { if(dg) dg.style.opacity = ''; }, 400); }
      return;
    }
    // Demasiado temprano — primeros 40% de la ventana
    const elapsedD = Date.now() - (G.parryWindowStart || 0);
    if (elapsedD < WARNING_DURATION * 0.40) {
      logCombat('💨 Demasiado pronto — espera a que el ataque se acerque.', 'log-miss');
      const dg = document.getElementById('btn-dodge');
      if (dg) { dg.style.opacity = '0.4'; setTimeout(() => { if(dg) dg.style.opacity = ''; }, 500); }
      return;
    }
    // ESQUIVA PERFECTA — solo válida en el último 60% de la ventana
    G.dodgeResult = 'perfect';
    logCombat('💨 ¡ESQUIVA PERFECTA!', 'log-crit');
    flashParry();
    Music.sfx('crit');
    return;
  }

  updateEnemyBar();

  // Check enemy death
  if (G.enemy.hp <= 0) {
    logCombat(`✦ ${G.enemy.name} ha sido derrotado!`, 'log-crit');
    flash('gold');
    Music.setState('victory');
    Music.sfx('crit');
    addToBestiary(G.enemy);
    reportKill(G.enemy.name);
    const _diffMult = Math.max(0.5, Math.min(2.0, G.enemy.maxHp / (getEnemyStatBudget(G.enemy.maxHp >= G.maxHp * 1.5).hpMax)));
      const xpReward = Math.floor((G.enemy.maxHp / 2 + roll(10, 25)) * _diffMult);
    gainXP(xpReward);

    // Tell AI enemy is defeated
    setTimeout(async () => {
      const msg = `El combate termina. Derroto a ${G.enemy.name}.`;
      endCombat();
      setLoading(true);
      try {
        const raw = await callClaude(msg, buildSystemPrompt());
        processResponse(raw);
      } catch(e) {}
      setLoading(false);
    }, 800);
    return;
  }

  // Aliados atacan; el loop del enemigo sigue corriendo independientemente
  allyAttackPhase(() => {});
}

export function allyAttackPhase(callback) {
  const allies = getActiveAllies();
  if (!allies.length || !G.enemy || G.enemy.hp <= 0) {
    callback();
    return;
  }

  let delay = 0;
  allies.forEach(ally => {
    delay += 320;
    setTimeout(() => {
      if (!G.enemy || G.enemy.hp <= 0) return;

      // Determine ally role & damage based on their data
      const allyPower = Math.max(6, Math.floor(G.level * 1.4 + (ally.affinity || 50) / 12));
      const isCrit = Math.random() < 0.12;
      const miss = Math.random() < 0.08;

      // Role-based attack style
      const isHealer = ally.role && /cura|priest|sacerd|sana/i.test(ally.role);
      const isMage   = ally.role && /mago|hech|bruj|arcan/i.test(ally.role);
      const isRogue  = ally.role && /ladron|sombra|asesino|explorador/i.test(ally.role);

      let dmg = 0;
      let atkLabel = '';
      let logType = 'log-info';

      if (isHealer) {
        // Healer allies heal the player instead
        const healAmt = roll(allyPower, allyPower + 8);
        G.hp = Math.min(G.maxHp, G.hp + healAmt);
        logCombat(`✨ ${ally.avatar || '👤'} ${ally.name} te cura ${healAmt} HP`, 'log-heal');
        Music.sfx('heal');
        updateUI();
        return;
      } else if (isMage) {
        dmg = roll(allyPower + 4, allyPower + 12);
        if (isCrit) dmg = Math.floor(dmg * 1.9);
        atkLabel = isCrit ? `✨ CRÍTICO MÁGICO!` : `✦ Conjuro`;
        logType = isCrit ? 'log-crit' : 'log-dmg';
      } else if (isRogue) {
        dmg = roll(allyPower + 2, allyPower + 10);
        if (isCrit) dmg = Math.floor(dmg * 2.2); // crit más alto
        atkLabel = isCrit ? `⚡ GOLPE FURTIVO CRÍTICO!` : `🗡 Ataque furtivo`;
        logType = isCrit ? 'log-crit' : 'log-dmg';
      } else {
        // Default warrior-style
        dmg = roll(allyPower, allyPower + 8);
        if (isCrit) dmg = Math.floor(dmg * 1.7);
        atkLabel = isCrit ? `⚡ CRÍTICO!` : `⚔ Ataque`;
        logType = isCrit ? 'log-crit' : 'log-dmg';
      }

      if (miss) {
        logCombat(`${ally.avatar || '👤'} ${ally.name} falla el ataque...`, 'log-miss');
        return;
      }

      G.enemy.hp = Math.max(0, G.enemy.hp - dmg);
      logCombat(`${ally.avatar || '👤'} ${ally.name} — ${atkLabel}: ${dmg} daño a ${G.enemy.name}`, logType);
      if (isCrit) { Music.sfx('crit'); flash('gold'); }
      else Music.sfx('attack');
      updateEnemyBar();

      // Check if ally killed the enemy
      if (G.enemy.hp <= 0) {
        logCombat(`✦ ${G.enemy.name} cae ante ${ally.name}!`, 'log-crit');
        flash('gold');
        Music.setState('victory');
        Music.sfx('crit');
        addToBestiary(G.enemy);
        const _diffMult = Math.max(0.5, Math.min(2.0, G.enemy.maxHp / (getEnemyStatBudget(G.enemy.maxHp >= G.maxHp * 1.5).hpMax)));
      const xpReward = Math.floor((G.enemy.maxHp / 2 + roll(10, 25)) * _diffMult);
        gainXP(xpReward);
      setTimeout(async () => {
        const msg = `El combate termina. ${G.enemy.name} muere envenenado.`;
        endCombat();
        try { await streamCombatTransition(msg); } catch(e) {}
      }, 800);
      }
    }, delay);
  });

  // Enemy turn after all allies
  setTimeout(callback, delay + 50);
}

export function enemyTurn() {
  if (!G.enemy || G.enemy.hp <= 0) return;
  G.enemy.turnCount = (G.enemy.turnCount || 0) + 1;

  // Tick enemy DOT (poison)
  if (G.enemy.dot > 0) {
    G.enemy.hp = Math.max(0, G.enemy.hp - G.enemy.dot);
    logCombat(`☠ Veneno: ${G.enemy.name} pierde ${G.enemy.dot} HP`, 'log-dmg');
    if (G.enemy.dotTurns !== undefined) {
      G.enemy.dotTurns--;
      if (G.enemy.dotTurns <= 0) { G.enemy.dot = 0; delete G.enemy.dotTurns; }
    }
    updateEnemyBar(); updateEnemyStatusUI();
    if (G.enemy.hp <= 0) {
      logCombat(`☠ ${G.enemy.name} muere por envenenamiento!`, 'log-crit');
      flash('gold'); Music.setState('victory');
      addToBestiary(G.enemy);
      const _diffMult = Math.max(0.5, Math.min(2.0, G.enemy.maxHp / (getEnemyStatBudget(G.enemy.maxHp >= G.maxHp * 1.5).hpMax)));
      const xpReward = Math.floor((G.enemy.maxHp / 2 + roll(10, 25)) * _diffMult);
      gainXP(xpReward); checkBossSkillDrop();
      setTimeout(async () => {
        const msg = `El combate termina. ${G.enemy.name} muere envenenado.`;
        endCombat();
        try { await streamCombatTransition(msg); } catch(e) {}
      }, 800);
      return;
    }
  }

  // Tick player buffs
  if (G.buffStrTurns > 0) {
    G.buffStrTurns--;
    if (G.buffStrTurns === 0) { G.str -= 4; logCombat('Grito de Guerra termina. STR normal.', 'log-info'); }
  }
  if (G.buffDragonTurns > 0) {
    G.buffDragonTurns--;
    if (G.buffDragonTurns === 0) { G.buffDragon = false; logCombat('Furia Dracónica termina.', 'log-info'); }
  }

  // Tick cooldowns
  Object.keys(G.skillCooldowns).forEach(id => {
    if (G.skillCooldowns[id] > 0) G.skillCooldowns[id]--;
  });

  // Slow: skip enemy turn
  if (G.enemy.slowTurns > 0) {
    G.enemy.slowTurns--;
    logCombat(`${G.enemy.name} se mueve despacio... (${G.enemy.slowTurns} restantes)`, 'log-miss');
    G.enemy.nextAttack = selectEnemyAttack();
    showEnemyIntent();
    updateCombatSkillButtons(); updateTransformUI(); updateCombatItemButtons(); updateUI(); updateEnemyStatusUI();
    return;
  }

  // Use the pre-selected attack (shown as intent)
  const atk = G.enemy.nextAttack || selectEnemyAttack();
  let baseDmg = Math.max(2, G.enemy.atk + roll(-2, 4));
  if (G.enemy.atkDown) baseDmg = Math.floor(baseDmg * (1 - G.enemy.atkDown));
  if (G.enemy.buffed) { baseDmg = Math.floor(baseDmg * 1.3); G.enemy.buffed = false; }

  // Handle attack type
  if (atk.type === 'defend') {
    // Enemy defends and heals
    const healAmt = Math.floor(G.enemy.maxHp * (atk.selfHeal || 0.05));
    G.enemy.hp = Math.min(G.enemy.maxHp, G.enemy.hp + healAmt);
    logCombat(`🛡 ${G.enemy.name} se defiende y recupera ${healAmt} HP`, 'log-info');
  } else if (atk.type === 'buff') {
    G.enemy.buffed = true;
    logCombat(`⬆ ${G.enemy.name} ${atk.name}: ¡se enfurece!`, 'log-info');
  } else {
    // Damage attack
    const dmgMult = atk.dmgMult || 1.0;
    const numHits = atk.hits || 1;

    // Evasion check
    if (G.evasionActive && Math.random() < 0.80) {
      G.evasionActive = false;
      logCombat(`Velo de Sombras: esquivaste ${atk.name} de ${G.enemy.name}!`, 'log-miss');
    } else {
      G.evasionActive = false;
      const evade = Math.random() < 0.08 + (G.agi - 10) * 0.01;
      if (evade) {
        logCombat(`Esquivaste ${atk.name} de ${G.enemy.name}!`, 'log-miss');
      } else {
        let totalDmg = 0;
        const armorDmgReduc = getEquipEffects().dmgReduction;
        for (let h = 0; h < numHits; h++) {
          let dmg = Math.floor(baseDmg * dmgMult);
          if (G.defending) dmg = Math.floor(dmg * 0.4);
          if (G.barrierActive) { dmg = Math.floor(dmg * 0.30); G.barrierActive = false; }
          if (G.shieldActive) { dmg = 0; G.shieldActive = false; logCombat('Escudo Arcano absorbe el ataque!', 'log-info'); }
          if (armorDmgReduc > 0) dmg = Math.max(1, Math.floor(dmg * (1 - armorDmgReduc)));
          totalDmg += dmg;
        }
        if (totalDmg > 0) {
          G.hp = Math.max(0, G.hp - totalDmg);
          const hitText = numHits > 1 ? ` (${numHits} golpes)` : '';
          const chargedText = atk.chargeMsg ? ' ¡ATAQUE CARGADO!' : '';
          logCombat(`${G.enemy.name} usa ${atk.name}: ${totalDmg} daño${hitText}${chargedText}${G.defending ? ' (bloqueado)' : ''}`, atk.chargeMsg ? 'log-crit' : 'log-dmg');
          Music.sfx(atk.chargeMsg ? 'crit' : 'hit');
          flash('red');
        }
        // Attack effects
        if (atk.effect === 'slow') {
          logCombat('¡El frío te ralentiza!', 'log-info');
        }
        if (atk.effect === 'curse') {
          if (!G.statusEffects.includes('Maldito')) {
            G.statusEffects.push('Maldito');
            logCombat('¡Has sido maldecido!', 'log-dmg');
          }
        }
        // Self-heal on hit
        if (atk.selfHeal && totalDmg > 0) {
          const eheal = Math.floor(totalDmg * atk.selfHeal);
          G.enemy.hp = Math.min(G.enemy.maxHp, G.enemy.hp + eheal);
          logCombat(`${G.enemy.name} drena ${eheal} HP`, 'log-info');
        }
      }
    }
  }

  // Select next attack for intent preview
  G.enemy.nextAttack = selectEnemyAttack();
  // Boss enrage at low HP
  if (G.enemy.hp < G.enemy.maxHp * 0.3 && G.enemy.turnCount > 3) {
    const heavyAttacks = getEnemyPattern().attacks.filter(a => a.dmgMult >= 1.5);
    if (heavyAttacks.length > 0 && Math.random() < 0.5) {
      G.enemy.nextAttack = heavyAttacks[Math.floor(Math.random() * heavyAttacks.length)];
    }
  }
  showEnemyIntent();

  // Equipment regen (MP/HP per action)
  { const regen = getEquipEffects();
    if (regen.mpRegen > 0 && G.hp > 0) G.mp = Math.min(G.maxMp, G.mp + regen.mpRegen);
    if (regen.hpRegen > 0 && G.hp > 0) G.hp = Math.min(G.maxHp, G.hp + regen.hpRegen); }

  updateEnemyBar(); updateEnemyStatusUI();
  updateCombatSkillButtons(); updateTransformUI(); updateCombatItemButtons();
  updateUI();

  if (G.hp <= 0) {
    G.hp = 0;
    logCombat('Has caído en combate...', 'log-dmg');
    const defeatedBy = G.enemy?.name || 'el enemigo';
    if (G.storyId === 'aistair') {
      triggerAistairDeath(defeatedBy);
    } else {
      G.statusEffects = ['Caído'];
      endCombat();
      Music.setState('death');
      addSystem(`${defeatedBy} te vence. Pero algo en ti se niega a apagarse...`);
      setQuickActions(['Levantarme con lo que queda', 'Invocar poder desesperado', 'Negociar o rendirme']);
      updateUI();
    }
  }
}

export function getEnemyPattern() {
  if (!G.enemy || !G.enemy.pattern) return ENEMY_PATTERNS.default;
  return ENEMY_PATTERNS[G.enemy.pattern] || ENEMY_PATTERNS.default;
}

export function selectEnemyAttack() {
  const pat = getEnemyPattern();
  const attacks = pat.attacks;
  const totalWeight = attacks.reduce((sum, a) => sum + a.weight, 0);
  let r = Math.random() * totalWeight;
  for (const atk of attacks) {
    r -= atk.weight;
    if (r <= 0) return atk;
  }
  return attacks[0];
}

export function useCombatItem(itemId) {
  if (!G.inCombat || !G.enemy) return;
  const item = G.consumables.find(c => c.id === itemId);
  if (!item || item.qty <= 0) return;
  item.qty--;
  if (item.qty <= 0) {
    G.consumables = G.consumables.filter(c => c.qty > 0);
  }

  if (item.effect === 'heal') {
    G.hp = Math.min(G.maxHp, G.hp + item.value);
    logCombat(`${item.icon} ${item.name}: +${item.value} HP`, 'log-heal');
    Music.sfx('heal');
  } else if (item.effect === 'mp') {
    G.mp = Math.min(G.maxMp, G.mp + item.value);
    logCombat(`${item.icon} ${item.name}: +${item.value} MP`, 'log-info');
    Music.sfx('magic');
  } else if (item.effect === 'bomb') {
    const dmg = item.value + roll(5, 15);
    G.enemy.hp = Math.max(0, G.enemy.hp - dmg);
    logCombat(`${item.icon} ${item.name}: ${dmg} daño!`, 'log-dmg');
    Music.sfx('crit'); flash('gold');
  } else if (item.effect === 'antidote') {
    G.statusEffects = G.statusEffects.filter(s => s !== 'Envenenado' && s !== 'Maldito');
    logCombat(`${item.icon} ${item.name}: estados negativos eliminados`, 'log-heal');
    Music.sfx('heal');
  }

  updateEnemyBar(); updateUI(); updateCombatItemButtons();
  if (G.enemy.hp <= 0) {
    logCombat(`✦ ${G.enemy.name} ha sido derrotado!`, 'log-crit');
    flash('gold'); Music.setState('victory'); Music.sfx('crit');
    addToBestiary(G.enemy);
    { const _dm = Math.max(0.5, Math.min(2.0, G.enemy.maxHp / (getEnemyStatBudget(G.enemy.maxHp >= G.maxHp * 1.5).hpMax))); gainXP(Math.floor((G.enemy.maxHp / 2 + roll(10, 25)) * _dm)); }
    checkBossSkillDrop();
      setTimeout(async () => {
        const msg = `El combate termina. ${G.enemy.name} muere envenenado.`;
        endCombat();
        try { await streamCombatTransition(msg); } catch(e) {}
      }, 800);
    return;
  }
  // El loop del enemigo sigue corriendo; no se necesita llamada manual
}
