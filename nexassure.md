# NexAssure — Assurance paramétrique sur Ethereum

[Retour au portfolio](../README.md)

## La règle

Le client paie une prime avant la clôture. Si le retard déclaré atteint le seuil prévu, il peut retirer une indemnité fixe, indépendamment de ses dépenses. Le contrat réserve les fonds à la souscription et refuse une souscription qu’il ne peut pas couvrir.

## Démonstration réalisée sur Sepolia

1. **Administration :** [dépôt de 0,09 ETH de test](https://sepolia.etherscan.io/tx/0x0aab17746c10a9a4da9dd572f4b40ad0a8a21fd98380bd2fcd8aff32d0c187e1).
2. **Client :** [paiement de la prime de 0,01 ETH de test](https://sepolia.etherscan.io/tx/0x3a48c9e1361e297e8572103a71f4db799cca5307f9564a7f769a8675fedc8540).
3. **Administration :** [clôture avec 105 minutes déclarées](https://sepolia.etherscan.io/tx/0xbec65f34e5e44d2e333fa0ff5e3e007ea2667ae75763fa6976b8ddd3e0bf64f9), pour un seuil de 100.
4. **Client :** [retrait de 0,10 ETH de test](https://sepolia.etherscan.io/tx/0xb7b1ff3675ad36fc511eb90bdf62138599e91733b23fb29172fb9100accab8fe).

Le contrat ouvre le droit au versement ; le client déclenche ensuite le retrait, une seule fois.

## Architecture et limites

Contrat Solidity avec OpenZeppelin ; interface HTML/JS avec Ethers.js ; MetaMask pour signer et Etherscan pour consulter les transactions. Pas de backend requis pour la démo.

L’administrateur joue le rôle d’un oracle simulé : le contrat applique le seuil, mais ne vérifie aucun vol réel. Une version destinée à un usage réel devrait notamment définir la mesure du retard, associer la couverture à un vol précis et utiliser une source indépendante. Aucun fonds réel n’est utilisé.
