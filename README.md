# 💧 Application Gestion d'Eau Potable — Tazafat Tagadirt
## تطبيق تدبير الماء الصالح للشرب

---

## 🚀 Installation & Lancement

### Prérequis
- Node.js version 16 ou plus (télécharger sur https://nodejs.org)
- npm (inclus avec Node.js)

---

### 1️⃣ Lancer le Backend (Serveur)

Ouvrez un terminal dans le dossier `backend/` :

```bash
cd backend
npm install
node server.js
```

✅ Le serveur démarre sur **http://localhost:3001**

---

### 2️⃣ Lancer le Frontend (Interface)

Ouvrez un **deuxième terminal** dans le dossier `frontend/` :

```bash
cd frontend
npm install
npm start
```

✅ L'application s'ouvre automatiquement sur **http://localhost:3000**

---

## 📱 Utilisation sur téléphone

1. Trouvez l'adresse IP de votre PC (ex: `192.168.1.5`)
2. Sur votre téléphone (même réseau WiFi), ouvrez : `http://192.168.1.5:3000`

---

## 📂 Structure de la base de données

La base SQLite est créée automatiquement dans `backend/water.db`

**Tables :**
- `clients` — Liste des 190 bénéficiaires
- `releves` — Relevés de compteurs mensuels

---

## ✨ Fonctionnalités

| Fonctionnalité | Description |
|---|---|
| 📊 Tableau de bord | Stats mensuelles, alertes, top consommateurs |
| 👥 Gestion clients | Ajouter, modifier, supprimer, chercher |
| 📋 Relevés | Saisir index, calcul automatique |
| 💳 Paiements | Suivi payé/impayé, confirmer paiements |
| 📄 PDF Avis | Générer et télécharger l'avis de consommation |
| 🧾 PDF Reçu | Générer et télécharger le reçu après paiement |
| 📱 WhatsApp | Envoyer notification directement |
| ⚠️ Alertes | Détection automatique consommation anormale |

---

## 💡 Formule de calcul

```
Consommation = Index actuel - Index précédent
Montant = (Consommation × 5 DH) + 10 DH (frais fixes)
```

---

## 📞 Support
Association Tazafat Tagadirt — Douar Toumanane, Tiznit
