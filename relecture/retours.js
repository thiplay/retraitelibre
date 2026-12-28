// Base des commentaires de la version test (Durable Object avec SQLite). Appelée seulement par worker.js.
const MAX_ESSAIS = 10, FENETRE = 15 * 60e3, MAX_RETOURS = 3000;
export class Retours {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS retours (id INTEGER PRIMARY KEY, page TEXT NOT NULL, prenom TEXT NOT NULL, texte TEXT NOT NULL, ancre TEXT, extrait TEXT, x REAL, y REAL, largeur INTEGER, video TEXT, cle TEXT NOT NULL, cree TEXT NOT NULL, traite INTEGER NOT NULL DEFAULT 0, supprime INTEGER NOT NULL DEFAULT 0)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS essais (qui TEXT NOT NULL, t INTEGER NOT NULL)`);
    this.menage();
  }
  // Plus aucun commentaire : la numérotation repart à 1.
  menage() { this.sql.exec('DELETE FROM retours WHERE NOT EXISTS (SELECT 1 FROM retours WHERE supprime = 0)'); }
  async fetch(req) { const { op, ...d } = await req.json(); return Response.json(this[`op_${op}`](d) ?? null); }
  lignes(q, ...v) { return this.sql.exec(q, ...v).toArray(); }

  // Codes faux : 10 essais par quart d'heure et par visiteur.
  op_bloque({ qui }) { this.sql.exec('DELETE FROM essais WHERE t < ?', Date.now() - FENETRE); return this.lignes('SELECT COUNT(*) AS n FROM essais WHERE qui = ?', qui)[0].n >= MAX_ESSAIS; }
  op_rate({ qui }) { this.sql.exec('INSERT INTO essais (qui, t) VALUES (?, ?)', qui, Date.now()); }

  op_liste({ page }) {
    const c = 'id, page, prenom, texte, ancre, extrait, x, y, largeur, video, cree, traite';
    return page ? this.lignes(`SELECT ${c} FROM retours WHERE supprime = 0 AND page = ? ORDER BY id`, page) : this.lignes(`SELECT ${c} FROM retours WHERE supprime = 0 ORDER BY page, id`);
  }
  op_ajoute({ r }) {
    if (this.lignes('SELECT COUNT(*) AS n FROM retours')[0].n >= MAX_RETOURS) return { plein: true };
    const cle = crypto.randomUUID();
    const [{ id }] = this.lignes('INSERT INTO retours (page, prenom, texte, ancre, extrait, x, y, largeur, video, cle, cree) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id', r.page, r.prenom, r.texte, r.ancre, r.extrait, r.x, r.y, r.largeur, r.video, cle, new Date().toISOString());
    return { id, cle };
  }
  op_traite({ id, traite }) { return this.lignes('UPDATE retours SET traite = ? WHERE id = ? AND supprime = 0 RETURNING id', traite ? 1 : 0, id).length > 0; }
  // La ligne reste, vidée de son contenu : un numéro ne sert pas deux fois tant qu'il reste des commentaires.
  op_supprime({ id, cle, proprio }) {
    const fait = this.lignes(`UPDATE retours SET supprime = 1, prenom = '', texte = '', extrait = NULL, video = NULL WHERE id = ? AND supprime = 0 AND (? = 1 OR cle = ?) RETURNING id`, id, proprio ? 1 : 0, cle ?? '').length > 0;
    if (fait) this.menage();
    return fait;
  }
}
