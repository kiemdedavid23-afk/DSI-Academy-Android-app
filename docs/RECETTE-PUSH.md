# RECETTE-PUSH.md — Lot C4

Fiche de recette des notifications push (lots C1 à C3). À passer sur **téléphone réel** (APK avec `google-services.json`), avec 2 comptes amis : **B** (ce téléphone) et **D** (autre téléphone ou site).

## Prérequis
- [ ] Workflow `check` vert (C1 à C4).
- [ ] Secret `GOOGLE_SERVICES_JSON` posé, APK installé.
- [ ] Moyen de lire côté Worker : `GET /api/installations` du compte B (ou la base), et les requêtes reçues par le Worker Notifications.

## Cas

| N° | Cas | Étapes | Résultat attendu | OK | KO | Constaté |
|---|---|---|---|---|---|---|
| 1 | Première connexion | B se connecte sur l'appareil neuf. | La demande de permission apparaît **une fois** (Android 13+). L'appareil est enregistré **actif** côté Worker, langue correcte. | ☐ | ☐ | |
| 2 | Push app fermée | B ferme l'app (balayée). D écrit à B. | Notification dans le canal « Messages ». Le texte ne contient pas le message. | ☐ | ☐ | |
| 3 | Ouverture, app fermée | Toucher la notification du cas 2. | L'app s'ouvre sur la bonne discussion. | ☐ | ☐ | |
| 4 | Arrière-plan | App en arrière-plan. D écrit. Toucher la notification. | Bonne discussion. | ☐ | ☐ | |
| 5 | Premier plan, autre écran | B dans la Bibliothèque. D écrit. | Aucune bannière en double ; le compteur de non lus monte (connexion en direct). | ☐ | ☐ | |
| 6 | Premier plan, discussion ouverte | B dans la discussion avec D. D écrit. | Message affiché, **aucune** bannière. | ☐ | ☐ | |
| 7 | Chaque type, 3 états | Provoquer : message, message Support, demande de contact, contact accepté, appel manqué, quota épuisé. App fermée, arrière-plan, premier plan. | Ouvre : discussion, Support, Contacts, Contacts, Accueil Communauté, Accueil Communauté. | ☐ | ☐ | |
| 8 | Langue FR / EN | B passe l'app en anglais, attend 10 s. D écrit. | Notification en anglais ; noms des canaux traduits (réglages Android). Retour en français : idem. | ☐ | ☐ | |
| 9 | Permission refusée | Réinstaller, refuser la permission. | L'app fonctionne. Réglages de la Communauté : carte « désactivées » + bouton. Le bouton ouvre les réglages d'Android ; après activation et retour, la carte passe à « activées » et un push s'affiche. | ☐ | ☐ | |
| 10 | Demande unique | Refuser, fermer, rouvrir l'app, se reconnecter. | La demande ne revient pas. | ☐ | ☐ | |
| 11 | Déconnexion | B se déconnecte. D écrit. | **Aucune** notification sur le téléphone de B. L'appareil est `revoked` côté Worker. | ☐ | ☐ | |
| 12 | Reconnexion | B se reconnecte (même compte). | L'appareil redevient actif (un seul envoi). Les push reviennent. | ☐ | ☐ | |
| 13 | Autre compte sur le même appareil | B se déconnecte, D se connecte sur ce téléphone. | L'appareil est rattaché à D ; B ne reçoit plus rien dessus. | ☐ | ☐ | |
| 14 | Pas d'envoi inutile | Ouvrir et fermer l'app 5 fois dans la journée, sans rien changer. | **Aucune** requête `POST /api/installations` (sauf à la première connexion et tous les 7 jours). Changer la langue : une seule requête, ~5 s après. | ☐ | ☐ | |
| 15 | Nouvelle installation (jeton neuf) | Effacer les données de l'app (ou réinstaller), se reconnecter. | Nouvel appareil actif ; push reçu. Le renouvellement de jeton lui-même ne peut pas être forcé depuis le téléphone : il est couvert par les tests unitaires. | ☐ | ☐ | |
| 16 | 6ᵉ appareil | Enregistrer 6 appareils actifs pour B (autres téléphones, ou requêtes d'installation). | Le plus ancien passe `revoked` et ne reçoit plus rien. Les 5 autres restent actifs. | ☐ | ☐ | |
| 17 | Push d'appel | Provoquer `call_incoming` (famille A). | Aucun plantage, aucune bannière (Partie D). | ☐ | ☐ | |
| 18 | Build sans Firebase | APK sans `google-services.json`. | L'app démarre et fonctionne, sans push, sans plantage. | ☐ | ☐ | |
| 19 | Aucune option push | Parcourir les réglages (Communauté et espace membre). | Aucun interrupteur « push ». Seule la carte d'état, sans bascule. | ☐ | ☐ | |

## Conclusion

| | |
|---|---|
| Date et appareils | |
| Version de l'APK | |
| Cas OK / KO | |
| Décision | ☐ Partie C validée ☐ Correctifs C4.x nécessaires |
