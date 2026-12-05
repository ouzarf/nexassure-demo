# NexAssure — assurance paramétrique de démonstration

Reconstruction indépendante du [projet pédagogique NexAssure](https://github.com/Wijdanebassiry/Projet-Assurance). Une campagne à la fois, Sepolia uniquement. L’administrateur joue le rôle d’un **oracle simulé** : il saisit manuellement un retard fictif. Il n’y a ni oracle indépendant, ni garantie financière réelle, ni compte e-mail. MetaMask signe les transactions ; les droits administratifs sont vérifiés par le contrat. Le seuil et les montants sont fixés au déploiement.

## Installer et lancer

1. Dans Remix, ouvrez `contracts/NexAssureDemo.sol` et compilez avec Solidity 0.8.30. Les imports OpenZeppelin sont fixés à 5.0.2.
2. Connectez MetaMask sur Sepolia avec **A (administrateur)**. Dans Remix, déployez via le fournisseur injecté avec `p=1000000000000000` (0,001 ETH de test), `amount=4000000000000000` (0,004) et `limit=180` (minutes).
3. Dans `web/config.js`, renseignez `address` avec l’adresse du contrat et `deploymentBlock` avec le numéro de bloc du déploiement pour parcourir l’historique complet. Sans ce bloc, l’historique se limite aux 500 derniers blocs.
4. Dans PowerShell, depuis le projet :

```powershell
py -m http.server 8090 --bind 127.0.0.1 --directory web
```

Ouvrez http://127.0.0.1:8090. Internet est nécessaire pour le RPC et Ethers.js. Aucun backend, base de données ni npm n’est nécessaire pour utiliser l’interface.

## Démo A → B

1. **A** connecte MetaMask, puis approvisionne la réserve avec **0,003 ETH de test**. Pour deux clients, prévoyez **0,006 ETH de test** avant les souscriptions.
2. **B (client)** connecte son propre wallet et souscrit avec **0,001 ETH de test**. La prime est lue depuis le contrat. Résultat : **Assuré**, réserve engagée **0,004**. Refus si la réserve manque ou si B a déjà souscrit.
3. **A** se reconnecte et clôture avec la mesure **185 minutes**. **Seuil atteint** : les nouvelles souscriptions cessent. À **179 minutes**, la campagne se clôture sans indemnité ; les primes ne sont pas remboursées. Ce second scénario nécessite un nouveau déploiement.
4. **B** se reconnecte, actualise et clique **Retirer mon indemnité**. Résultat : **Indemnité retirée** et lien Etherscan. Le retrait est individuel et ne peut pas être répété. L’administrateur ne peut retirer que le surplus après clôture, au-delà des indemnités réservées.
5. Contrôlez la vue publique et **Historique blockchain** sans wallet. Le panneau admin affiche les 20 derniers assurés. Après un changement de compte, reconnectez MetaMask.

Les comptes qui écrivent doivent disposer d’ETH de test pour le gaz. Ne publiez ni clé privée ni données personnelles. Ce prototype n’a pas été audité et ne doit pas servir avec de l’argent réel.

## Tests locaux facultatifs

Avec Node.js : `npm install --ignore-scripts`, puis `npm test`. Le test déploie sur un EVM local et couvre l’insuffisance de réserve, la prime exacte, les rôles, le seuil, les deux issues et le retrait unique. Ganache est réservé aux tests. Aucun déploiement Sepolia ni test MetaMask réel n’est inclus.
