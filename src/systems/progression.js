import { G } from '../state.js';
import { showNotif } from '../ui/notifications.js';

export function addToBestiary(enemy) {
  if (!enemy) return;
  const existing = G.bestiary.find(b => b.name === enemy.name);
  if (existing) {
    existing.timesDefeated++;
  } else {
    G.bestiary.push({
      name: enemy.name,
      avatar: enemy.avatar || '👹',
      title: enemy.title || '',
      maxHp: enemy.maxHp,
      timesDefeated: 1,
      zone: G.currentZone,
    });
    showNotif(`📖 Nuevo en bestiario: ${enemy.name}`, 'item');
  }
}
