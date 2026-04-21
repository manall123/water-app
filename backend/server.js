const express = require('express');
const cors = require('cors');
const initSqlJs = require('sql.js');
const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const DB_PATH = path.join(__dirname, 'water.db');
let db;

// ─── SAVE DB TO DISK ──────────────────────────────────────────────────────────
function saveDB() {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

// ─── QUERY HELPERS ────────────────────────────────────────────────────────────
function all(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}
function get(sql, params = []) { return all(sql, params)[0] || null; }
function run(sql, params = []) {
  db.run(sql, params);
  return { lastInsertRowid: Number(get('SELECT last_insert_rowid() as id').id) };
}

// ─── INIT DB ──────────────────────────────────────────────────────────────────
async function initDB() {
  const SQL = await initSqlJs();
  db = fs.existsSync(DB_PATH)
    ? new SQL.Database(fs.readFileSync(DB_PATH))
    : new SQL.Database();

  db.run(`CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    numero INTEGER UNIQUE NOT NULL,
    nom TEXT NOT NULL, prenom TEXT NOT NULL,
    telephone TEXT, adresse TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS releves (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    mois INTEGER NOT NULL, annee INTEGER NOT NULL,
    index_actuel REAL NOT NULL, index_precedent REAL NOT NULL,
    statut TEXT DEFAULT 'impaye', date_paiement TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (client_id) REFERENCES clients(id)
  )`);

  saveDB();

  // Seed fictive data
  if (get('SELECT COUNT(*) as c FROM clients').c === 0) {
    const clients = [
      [1,'Aabass','Mohammed','0661234501','Douar Toumanane N°1'],
      [2,'Kaddouri','Ahmed','0661234502','Douar Toumanane N°2'],
      [3,'Kharrou','Hassan','0661234503','Douar Toumanane N°3'],
      [4,'Laarif','Ibrahim','0661234504','Douar Toumanane N°4'],
      [5,'Bouazza','Youssef','0661234505','Douar Toumanane N°5'],
      [6,'Tizniti','Rachid','0661234506','Douar Toumanane N°6'],
      [7,'Marzouq','Salim','0661234507','Douar Toumanane N°7'],
      [8,'Ait Hssain','Fatima','0661234508','Douar Toumanane N°8'],
      [9,'Boujemaa','Abdellah','0661234509','Douar Toumanane N°9'],
      [10,'Salmani','Omar','0661234510','Douar Toumanane N°10'],
      [11,'Touhami','Brahim','0661234511','Douar Toumanane N°11'],
      [12,'Aouad','Mustapha','0661234512','Douar Toumanane N°12'],
      [13,'Ziani','Khalid','0661234513','Douar Toumanane N°13'],
      [14,'Benali','Aziz','0661234514','Douar Toumanane N°14'],
      [15,'Naimi','Said','0661234515','Douar Toumanane N°15'],
    ];
    clients.forEach(c => db.run('INSERT INTO clients (numero,nom,prenom,telephone,adresse) VALUES (?,?,?,?,?)', c));

    const now = new Date();
    for (let cid = 1; cid <= 15; cid++) {
      let base = 100 + cid * 10;
      for (let m = 0; m < 3; m++) {
        const d = new Date(now.getFullYear(), now.getMonth() - 2 + m, 1);
        const mois = d.getMonth() + 1, annee = d.getFullYear();
        const conso = Math.floor(Math.random() * 15) + 5;
        const statut = m < 2 ? 'paye' : (Math.random() > 0.3 ? 'impaye' : 'paye');
        const datePaiement = statut === 'paye' ? `${annee}-${String(mois).padStart(2,'0')}-15` : null;
        db.run('INSERT INTO releves (client_id,mois,annee,index_actuel,index_precedent,statut,date_paiement) VALUES (?,?,?,?,?,?,?)',
          [cid, mois, annee, base + conso, base, statut, datePaiement]);
        base += conso;
      }
    }
    saveDB();
    console.log('✅ Base de données initialisée avec 15 clients fictifs');
  }
}

// ─── CLIENTS ──────────────────────────────────────────────────────────────────
app.get('/api/clients', (req, res) => {
  const { search } = req.query;
  if (search) {
    const s = `%${search}%`;
    res.json(all('SELECT * FROM clients WHERE nom LIKE ? OR prenom LIKE ? OR CAST(numero AS TEXT) LIKE ? ORDER BY numero', [s,s,s]));
  } else {
    res.json(all('SELECT * FROM clients ORDER BY numero'));
  }
});

app.get('/api/clients/:id', (req, res) => {
  const c = get('SELECT * FROM clients WHERE id=?', [req.params.id]);
  if (!c) return res.status(404).json({ error: 'Client non trouvé' });
  res.json(c);
});

app.post('/api/clients', (req, res) => {
  try {
    const { numero, nom, prenom, telephone, adresse } = req.body;
    const r = run('INSERT INTO clients (numero,nom,prenom,telephone,adresse) VALUES (?,?,?,?,?)', [numero,nom,prenom,telephone,adresse]);
    saveDB();
    res.json({ id: r.lastInsertRowid, message: 'Client ajouté' });
  } catch(e) { res.status(400).json({ error: e.message }); }
});

app.put('/api/clients/:id', (req, res) => {
  const { nom, prenom, telephone, adresse } = req.body;
  db.run('UPDATE clients SET nom=?,prenom=?,telephone=?,adresse=? WHERE id=?', [nom,prenom,telephone,adresse,req.params.id]);
  saveDB();
  res.json({ message: 'Mis à jour' });
});

app.delete('/api/clients/:id', (req, res) => {
  db.run('DELETE FROM clients WHERE id=?', [req.params.id]);
  saveDB();
  res.json({ message: 'Supprimé' });
});

app.get('/api/clients/:id/historique', (req, res) => {
  res.json(all(`
    SELECT mois, annee, index_actuel, index_precedent,
           (index_actuel-index_precedent) as consommation,
           ((index_actuel-index_precedent)*5+10) as montant,
           statut, date_paiement
    FROM releves WHERE client_id=? ORDER BY annee DESC, mois DESC LIMIT 12
  `, [req.params.id]));
});

// ─── RELEVES ──────────────────────────────────────────────────────────────────
app.get('/api/releves', (req, res) => {
  const { mois, annee, client_id, statut } = req.query;
  let q = `SELECT r.*, c.nom, c.prenom, c.numero, c.telephone,
           (r.index_actuel-r.index_precedent) as consommation,
           ((r.index_actuel-r.index_precedent)*5+10) as montant
    FROM releves r JOIN clients c ON r.client_id=c.id WHERE 1=1`;
  const p = [];
  if (mois)      { q += ' AND r.mois=?';      p.push(mois); }
  if (annee)     { q += ' AND r.annee=?';     p.push(annee); }
  if (client_id) { q += ' AND r.client_id=?'; p.push(client_id); }
  if (statut)    { q += ' AND r.statut=?';    p.push(statut); }
  q += ' ORDER BY c.numero';
  res.json(all(q, p));
});

app.post('/api/releves', (req, res) => {
  const { client_id, mois, annee, index_actuel, index_precedent } = req.body;
  if (get('SELECT id FROM releves WHERE client_id=? AND mois=? AND annee=?', [client_id,mois,annee]))
    return res.status(400).json({ error: 'Un relevé existe déjà pour ce client ce mois-ci' });

  const r = run('INSERT INTO releves (client_id,mois,annee,index_actuel,index_precedent) VALUES (?,?,?,?,?)',
    [client_id, mois, annee, index_actuel, index_precedent]);
  saveDB();

  const conso = index_actuel - index_precedent;
  const avg = get('SELECT AVG(index_actuel-index_precedent) as avg_conso FROM releves WHERE client_id=? AND id!=?', [client_id, r.lastInsertRowid]);
  const alerte = avg && Number(avg.avg_conso) > 0 && conso > Number(avg.avg_conso) * 2;

  res.json({
    id: r.lastInsertRowid,
    message: 'Relevé ajouté',
    alerte,
    message_alerte: alerte ? `Consommation anormale : ${conso.toFixed(1)} m³ (moyenne: ${Number(avg.avg_conso).toFixed(1)} m³)` : null
  });
});

app.patch('/api/releves/:id/paiement', (req, res) => {
  const { statut } = req.body;
  const dp = statut === 'paye' ? new Date().toISOString().split('T')[0] : null;
  db.run('UPDATE releves SET statut=?,date_paiement=? WHERE id=?', [statut, dp, req.params.id]);
  saveDB();
  res.json({ message: 'Statut mis à jour' });
});

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
app.get('/api/dashboard', (req, res) => {
  const now = new Date();
  const mois  = parseInt(req.query.mois)  || now.getMonth() + 1;
  const annee = parseInt(req.query.annee) || now.getFullYear();
  let pm = mois - 1, pa = annee;
  if (pm === 0) { pm = 12; pa--; }

  const stats = get(`SELECT COUNT(*) as total_releves,
    SUM(index_actuel-index_precedent) as total_conso,
    SUM(CASE WHEN statut='paye' THEN (index_actuel-index_precedent)*5+10 ELSE 0 END) as revenus_collectes,
    SUM(CASE WHEN statut='impaye' THEN (index_actuel-index_precedent)*5+10 ELSE 0 END) as revenus_en_attente,
    SUM(CASE WHEN statut='paye' THEN 1 ELSE 0 END) as nb_payes,
    SUM(CASE WHEN statut='impaye' THEN 1 ELSE 0 END) as nb_impayes
    FROM releves WHERE mois=? AND annee=?`, [mois, annee]);

  const statsPrev = get(`SELECT SUM(index_actuel-index_precedent) as total_conso,
    SUM(CASE WHEN statut='paye' THEN (index_actuel-index_precedent)*5+10 ELSE 0 END) as revenus_collectes
    FROM releves WHERE mois=? AND annee=?`, [pm, pa]);

  const topConsommateurs = all(`SELECT c.nom, c.prenom, c.numero,
    (r.index_actuel-r.index_precedent) as consommation,
    ((r.index_actuel-r.index_precedent)*5+10) as montant, r.statut
    FROM releves r JOIN clients c ON r.client_id=c.id
    WHERE r.mois=? AND r.annee=? ORDER BY consommation DESC LIMIT 5`, [mois, annee]);

  const alertes = all(`SELECT c.nom, c.prenom, c.numero,
    (r.index_actuel-r.index_precedent) as consommation
    FROM releves r JOIN clients c ON r.client_id=c.id
    WHERE r.mois=? AND r.annee=?
    AND (r.index_actuel-r.index_precedent) > (
      SELECT AVG(r2.index_actuel-r2.index_precedent)*2
      FROM releves r2 WHERE r2.client_id=r.client_id AND r2.id!=r.id
    )`, [mois, annee]);

  res.json({ mois, annee, stats, statsPrev, topConsommateurs, alertes });
});

// ─── PDF HELPERS ──────────────────────────────────────────────────────────────
const MOIS_FR = ['','Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

app.get('/api/pdf/avis/:id', (req, res) => {
  const r = get(`SELECT r.*, c.nom, c.prenom, c.numero, c.telephone, c.adresse,
    (r.index_actuel-r.index_precedent) as consommation,
    ((r.index_actuel-r.index_precedent)*5+10) as montant
    FROM releves r JOIN clients c ON r.client_id=c.id WHERE r.id=?`, [req.params.id]);
  if (!r) return res.status(404).json({ error: 'Relevé non trouvé' });

  const doc = new PDFDocument({ size: 'A5', margin: 40 });
  res.setHeader('Content-Type','application/pdf');
  res.setHeader('Content-Disposition',`attachment; filename=avis_${r.numero}_${r.mois}_${r.annee}.pdf`);
  doc.pipe(res);

  // Header
  doc.rect(0,0,doc.page.width,78).fill('#0e7490');
  doc.fillColor('white').fontSize(14).font('Helvetica-Bold').text('جمعية تزفات وتاكاديرت',40,10,{align:'center'});
  doc.fontSize(9).font('Helvetica').text('Association Tazafat Tagadirt — Toumanane, Tiznit',40,32,{align:'center'});
  doc.text('توزيع الماء الصالح للشرب',40,48,{align:'center'});

  doc.fillColor('#0e7490').fontSize(12).font('Helvetica-Bold')
     .text('AVIS DE CONSOMMATION  —  إشعار الاستهلاك',40,90,{align:'center'});
  doc.moveTo(40,110).lineTo(doc.page.width-40,110).strokeColor('#0e7490').lineWidth(2).stroke();

  doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text('Informations Client',40,120);
  doc.font('Helvetica').fontSize(10)
     .text(`N° : ${r.numero}`,40,136).text(`Nom : ${r.prenom} ${r.nom}`,40,151)
     .text(`Tél : ${r.telephone||'—'}`,40,166).text(`Adresse : ${r.adresse||'—'}`,40,181);

  doc.moveTo(40,200).lineTo(doc.page.width-40,200).strokeColor('#e2e8f0').lineWidth(1).stroke();
  doc.font('Helvetica-Bold').text('Détail de consommation',40,210);

  const rows=[
    ['Période / الفترة',`${MOIS_FR[r.mois]} ${r.annee}`],
    ['Index précédent',`${r.index_precedent} m³`],
    ['Index actuel',`${r.index_actuel} m³`],
    ['Consommation',`${Number(r.consommation).toFixed(1)} m³`],
    ['Tarif','5 DH/m³ + 10 DH (frais fixes)'],
  ];
  rows.forEach(([l,v],i)=>{
    const y=228+i*18;
    if(i%2===0) doc.rect(40,y,doc.page.width-80,18).fill('#f0f9ff');
    doc.fillColor('#334155').font('Helvetica').fontSize(9).text(l,46,y+4).text(v,230,y+4);
  });

  const ty=228+rows.length*18+8;
  doc.rect(40,ty,doc.page.width-80,30).fill('#0e7490');
  doc.fillColor('white').font('Helvetica-Bold').fontSize(13)
     .text(`MONTANT À PAYER :  ${Number(r.montant).toFixed(2)} DH`,40,ty+8,{align:'center'});
  doc.fillColor('#94a3b8').font('Helvetica').fontSize(8)
     .text(`Généré le ${new Date().toLocaleDateString('fr-FR')}`,40,ty+48,{align:'center'});
  doc.end();
});

app.get('/api/pdf/recu/:id', (req, res) => {
  const r = get(`SELECT r.*, c.nom, c.prenom, c.numero, c.telephone, c.adresse,
    (r.index_actuel-r.index_precedent) as consommation,
    ((r.index_actuel-r.index_precedent)*5+10) as montant
    FROM releves r JOIN clients c ON r.client_id=c.id WHERE r.id=?`, [req.params.id]);
  if (!r) return res.status(404).json({ error: 'Relevé non trouvé' });
  if (r.statut !== 'paye') return res.status(400).json({ error: 'Paiement non confirmé' });

  const doc = new PDFDocument({ size: 'A5', margin: 40 });
  res.setHeader('Content-Type','application/pdf');
  res.setHeader('Content-Disposition',`attachment; filename=recu_${r.numero}_${r.mois}_${r.annee}.pdf`);
  doc.pipe(res);

  doc.rect(0,0,doc.page.width,78).fill('#065f46');
  doc.fillColor('white').fontSize(14).font('Helvetica-Bold').text('جمعية تزفات وتاكاديرت',40,10,{align:'center'});
  doc.fontSize(9).font('Helvetica').text('Association Tazafat Tagadirt — Toumanane, Tiznit',40,32,{align:'center'});
  doc.text('وصل الأداء — REÇU DE PAIEMENT',40,50,{align:'center'});

  doc.fillColor('#065f46').fontSize(12).font('Helvetica-Bold')
     .text('✓  REÇU DE PAIEMENT  —  وصل الأداء  ✓',40,90,{align:'center'});
  doc.moveTo(40,110).lineTo(doc.page.width-40,110).strokeColor('#065f46').lineWidth(2).stroke();

  doc.fillColor('#0f172a').fontSize(10).font('Helvetica')
     .text(`N° : ${r.numero}`,40,122).text(`Nom : ${r.prenom} ${r.nom}`,40,138)
     .text(`Tél : ${r.telephone||'—'}`,40,153)
     .text(`Période : ${MOIS_FR[r.mois]} ${r.annee}`,40,168)
     .text(`Consommation : ${Number(r.consommation).toFixed(1)} m³`,40,183)
     .text(`Date paiement : ${r.date_paiement||new Date().toLocaleDateString('fr-FR')}`,40,198);

  const ty=220;
  doc.rect(40,ty,doc.page.width-80,32).fill('#065f46');
  doc.fillColor('white').font('Helvetica-Bold').fontSize(14)
     .text(`MONTANT REÇU :  ${Number(r.montant).toFixed(2)} DH`,40,ty+9,{align:'center'});
  doc.fillColor('#065f46').font('Helvetica-Bold').fontSize(11)
     .text('✓  PAIEMENT CONFIRMÉ  —  تم الأداء  ✓',40,ty+52,{align:'center'});
  doc.fillColor('#94a3b8').font('Helvetica').fontSize(8)
     .text(`Généré le ${new Date().toLocaleDateString('fr-FR')}`,40,ty+76,{align:'center'});
  doc.end();
});

// ─── START ────────────────────────────────────────────────────────────────────
initDB().then(() => {
  app.listen(3001, () => console.log('✅ Serveur sur http://localhost:3001'));
}).catch(console.error);
