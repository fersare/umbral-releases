import { G } from '../state.js';

export function getActiveAllies() {
  return G.npcs.filter(n =>
    (n.relation === 'ally' || n.relation === 'partner' || n.affinity >= 65) &&
    n.name && n.name.length > 0
  );
}
