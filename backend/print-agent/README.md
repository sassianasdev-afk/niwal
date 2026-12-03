# Agent d'impression Niwal (PC du café)

Le backend tourne sur Vercel (cloud) et **ne peut pas** joindre une imprimante
sur le réseau local du café (`192.168.x.x`). Cet agent tourne sur le PC du café,
récupère les tickets depuis le backend et les envoie à l'imprimante
thermique en ESC/POS brut (port `9100`).

## 1. Configuration Vercel (backend)

Dans le projet **backend** → Settings → Environment Variables, ajoute :

| Clé                | Valeur                              |
| ------------------ | ----------------------------------- |
| `PRINT_MODE`       | `agent`                             |
| `PRINT_AGENT_KEY`  | un secret long (ex: `niwal-print-2026-x9f2`) |

Puis **Redeploy** le backend. Sans ces variables, le serveur reste en mode
`direct` (impossible depuis Vercel).

## 2. Configuration du PC du café

1. Installer Node.js 18+ (https://nodejs.org).
2. Copier `config.example.json` en `config.json`.
3. Éditer `config.json` :
   - `agentKey` : **la même valeur** que `PRINT_AGENT_KEY` sur Vercel.
   - `printerIp` : l'IP de l'imprimante sur le réseau local (ex: `192.168.1.50`).
   - `printerPort` : `9100` en général.
4. Double-cliquer `start-agent.bat`.

Tu dois voir :

```
Agent Niwal démarré → https://niwalserverjs.vercel.app
Imprimante : 192.168.1.50:9100 | poll 5000 ms
```

## 3. Vérification

- Sur le site (barman) → page **Imprimante** → **Tester la connexion** :
  doit afficher « Agent d'impression en ligne ».
- Cliquer **Tester** : le ticket de test doit sortir.
- Ensuite le bouton **Imprimer** d'une commande fonctionne.

## 4. Démarrage automatique Windows

Créer un raccourci de `start-agent.bat` dans :
`C:\Users\<utilisateur>\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Startup`

Ou utiliser le Planificateur de tâches (déclencheur : ouverture de session).

## Dépannage

- `⚠ 401 ...` → la clé `agentKey` ne correspond pas à `PRINT_AGENT_KEY` sur Vercel.
- `⚠ 500 ... PRINT_AGENT_KEY n'est pas configurée` → il faut ajouter la variable
  sur Vercel puis **redeploy** (pas juste sauvegarder).
- `❌ imprimante injoignable` → vérifier l'IP, que l'imprimante est allumée et
  sur le même Wi-Fi/LAN que le PC, et que le port 9100 est ouvert.
- L'agent tourne mais le site dit hors ligne → le PC est en veille / l'agent
  est fermé / le pare-feu bloque les requêtes sortantes.
