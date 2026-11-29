# Phytolie — Guide de design et d’expérience utilisateur

Document de référence pour l’agent de développement dans VS Code. Créé le 29 novembre 2026 à partir des trois vidéos fournies par l’utilisateur.

## 1. Objet et portée

Améliorer la lisibilité, la hiérarchie visuelle et le retour des interactions de Phytolie, en conservant son identité botanique et ses fonctionnalités.

Ce guide distingue :
- **Conseil vidéo** : principe relevé dans les textes et exemples affichés à l’écran.
- **Adaptation Phytolie** : recommandation de conception pour ce projet, qui ne constitue pas une citation de la vidéo.
- **Choix d’implémentation** : valeurs et méthodes proposées ici, à ajuster après vérification dans l’application.

Les vidéos ont été examinées au moyen d’images extraites à intervalles réguliers, avec leurs sous-titres visibles. Ce document est une synthèse visuelle, pas une transcription audio intégrale. Les horodatages sont des repères approximatifs, à quelques secondes près. Les noms de lois cités dans les vidéos sont repris comme conseils de leur auteur, sans validation scientifique indépendante.

**Ce fichier décrit le travail à réaliser ; il ne signifie pas que les changements sont déjà implémentés.**

## 2. Sources vérifiables

Auteur affiché dans les trois vidéos : **@matteocourquin**.

| Référence | Titre affiché | Fichier local examiné | Durée indiquée par le lecteur |
| --- | --- | --- | --- |
| V1 | 10 conseils UX qui changent tout | `WhatsApp Video 2 2026-11-29 at 19.10.01.mp4` | Environ 49 s |
| V2 | 20 détails de design pro vs amateur | `WhatsApp Video 2026-11-29 at 19.10.01.mp4` | Environ 68 s |
| V3 | 4 règles de couleur pour ton app | `WhatsApp Video 3 2026-11-29 at 19.10.01.mp4` | Environ 50 s |

Copies initialement jointes à la conversation :
- [1000017749.mp4](https://chatgpt.com/library?file_id=libfile_9371a55232c88191a76eee7bc9a8d5cb&account_id=personal)
- [1000017750.mp4](https://chatgpt.com/library?file_id=libfile_03081b9beb5881919e5a6e6fdf8fa01c&account_id=personal)
- [1000017748.mp4](https://chatgpt.com/library?file_id=libfile_0bcf5a917abc8191861ba787041d59cf&account_id=personal)

Ces liens identifient les pièces jointes initiales. La correspondance exacte entre chaque pièce jointe initiale et chaque copie WhatsApp locale n’a pas été vérifiée. Pour les citations ci-dessous, le titre et le nom local du tableau font foi. La correspondance entre les trois liens TikTok courts initiaux et V1/V2/V3 n’est pas établie.

## 3. Instructions à l’agent VS Code

1. Lire les instructions du dépôt et examiner l’état Git avant toute modification.
2. Consulter ce guide puis les composants et écrans existants. Ne pas supposer qu’un problème existe uniquement parce qu’il figure ici.
3. Appliquer d’abord les améliorations qui servent une tâche réelle : comprendre les soins, retrouver une plante, enregistrer une action, gérer une délégation.
4. Conserver les parcours, les données, les API, les contrôles de sécurité et les préférences d’accessibilité.
5. Modifier les composants partagés avant de multiplier les corrections locales.
6. Traiter les animations décoratives comme facultatives et respecter la réduction des animations.
7. Justifier les conseils non retenus par leur faible intérêt dans le contexte observé.
8. Vérifier le rendu sur mobile et sur le Web, puis exécuter les contrôles adaptés aux modifications.

Ne pas transformer ce document en refonte arbitraire. Les conseils vidéo sont des heuristiques de conception : leur application dépend de l’écran et ne doit pas nuire à l’accessibilité.

## 4. V1 — Les 10 conseils UX

Les formulations ci-dessous paraphrasent les principes affichés. La colonne Phytolie contient les adaptations proposées.

| ID | Repère vidéo | Conseil vidéo | Adaptation Phytolie |
| --- | --- | --- | --- |
| UX-01 | V1, 00:03 | Confirmer une action avec une coche et une légère pulsation. | Après un enregistrement réussi, afficher un état explicite comme « Soin enregistré ». Une pulsation unique peut compléter ce retour si les animations sont autorisées. |
| UX-02 | V1, 00:06 | Agrandir un élément plutôt que le remplacer brutalement. | Lors du passage d’une carte plante au détail, conserver autant que possible le nom et la photo comme repères. Une transition partagée reste facultative selon les outils existants. |
| UX-03 | V1, 00:09–00:12 | Adoucir un changement d’icône par un fondu et un léger flou. | Pour un changement d’état, privilégier un fondu discret. N’ajouter du flou que s’il apporte une continuité visible sans coût ou perte de netteté gênante. |
| UX-04 | V1, 00:15–00:18 | Utiliser un effet élastique en fin de défilement. | Conserver le comportement natif de la plateforme lorsqu’il existe. Ne pas imposer un rebond artificiel sur toutes les plateformes. |
| UX-05 | V1, 00:21–00:24 | Révéler une image par un masque plutôt que par un simple fondu. | Effet envisageable pour une grande photo botanique ou une présentation initiale. À éviter sur chaque vignette de collection. |
| UX-06 | V1, 00:27 | Conserver un seul point focal en atténuant l’arrière-plan. | Dans une modale d’ajout ou de confirmation, mettre le formulaire et son action principale au premier plan. Atténuer le contenu derrière la modale et gérer le focus. |
| UX-07 | V1, 00:30–00:33 | Réduire l’animation pour les interactions fréquentes. | Navigation, recherche et filtres doivent répondre sans attente imposée. Réserver les animations plus visibles aux changements significatifs. |
| UX-08 | V1, 00:36 | Loi de Fitts : préférer une cible grande et proche. | Préserver des zones tactiles confortables pour arroser, valider, fermer et naviguer. Éviter les icônes minuscules comme seules cibles. |
| UX-09 | V1, 00:39 | Loi de Hick : limiter les choix simultanés. | Garder les actions fréquentes visibles et ranger les actions occasionnelles dans un menu secondaire. Ne pas cacher une action nécessaire au parcours. |
| UX-10 | V1, 00:42–00:45 | Seuil de Doherty : montrer une réponse immédiate à l’interaction. | Montrer immédiatement l’état pressé ou le chargement. Ne confirmer la réussite qu’après le résultat réel ; une mise à jour optimiste exige une restauration fiable en cas d’échec. |

### Décisions pour Phytolie

**Priorité forte** : UX-01, UX-06, UX-07, UX-08, UX-09 et UX-10.

**Selon le contexte** : UX-02 et UX-03, si la transition facilite réellement la compréhension.

**Facultatif** : UX-04 et UX-05. Aucun ajout de dépendance lourde ou de délai ne se justifie pour reproduire seulement leur effet visuel.

## 5. V2 — Les 20 détails de design

La liste complète est visible en fin de vidéo, autour de 01:03. Les repères suivants identifient les exemples correspondants.

| ID | Repère vidéo | Conseil vidéo | Adaptation Phytolie |
| --- | --- | --- | --- |
| UI-01 | V2, 00:03–00:06 | Aligner les paragraphes à gauche. | Aligner descriptions de plantes, consignes de soin, aides et textes de formulaire à gauche. Garder le centrage pour les contenus courts qui en bénéficient. |
| UI-02 | V2, 00:09 | Donner au texte une taille proportionnée au bouton. | Éviter un bouton visuellement surdimensionné autour d’un petit libellé. L’exemple affiche un padding de 10 px vertical et 20 px horizontal ; ce sont des valeurs d’exemple, pas une norme à imposer. |
| UI-03 | V2, 00:12–00:15 | Utiliser une graisse normale pour le texte courant. | Réserver les graisses fortes aux titres, valeurs utiles, actions et états sélectionnés. |
| UI-04 | V2, 00:18 | Teinter légèrement les gris ; l’exemple utilise du bleu. | Conserver les neutres légèrement verts déjà présents dans Phytolie. Le bleu de la démonstration n’impose pas un changement d’identité. |
| UI-05 | V2, 00:21 | Éloigner l’action de suppression des autres actions. | Séparer « Supprimer la plante » d’« Enregistrer » et des actions de soin. Identifier explicitement l’action destructive et appliquer la confirmation existante appropriée. |
| UI-06 | V2, 00:24 | Resserrer l’interligne des titres. | Éviter les grands espaces entre les lignes d’un titre tout en préservant les accents, les retours à la ligne et les préférences de lecture. |
| UI-07 | V2, 00:27 | Préférer plusieurs ombres légères à une grosse ombre. | Si une ombre est utile, la rendre discrète et cohérente avec la plateforme. Une bordure ou une surface contrastée peut suffire pour les cartes. |
| UI-08 | V2, 00:30 | Écrire les libellés en casse de phrase. | Utiliser « Ajouter une plante », « Mes plantes », « Enregistrer le soin ». Garder les capitales décoratives éventuelles limitées à la signature de marque. |
| UI-09 | V2, 00:33–00:36 | Teinter le texte sur un fond coloré. | Utiliser une couleur de texte adaptée à chaque surface sémantique. Conserver un contraste suffisant, y compris dans les alertes et le mode contraste élevé. |
| UI-10 | V2, vers 00:36–00:39 | Aligner les éléments sur leur ligne de base. | Soigner l’alignement des libellés, valeurs et unités. Vérifier séparément les icônes dont l’alignement visuel diffère de celui du texte. |
| UI-11 | V2, 00:39 | Placer le libellé au-dessus du champ. | Afficher un libellé persistant pour le nom, l’espèce, la pièce et les informations de soin. Un placeholder ne remplace pas ce libellé. |
| UI-12 | V2, 00:42 | Garder une même teinte dans les nuances d’une palette. | Construire les variations du vert de marque de façon cohérente. Les couleurs de danger ou d’avertissement gardent un rôle distinct. |
| UI-13 | V2, 00:45 | Donner davantage de padding sur les côtés qu’en haut et en bas. | Ajuster boutons et messages compacts avec plus d’espace horizontal si nécessaire. Ne pas réduire leur hauteur tactile pour reproduire cette proportion. |
| UI-14 | V2, vers 00:45–00:48 | Nommer l’action dans le bouton. | Préférer « Ajouter la plante », « Enregistrer les modifications », « Envoyer l’invitation » à un libellé vague comme « OK ». |
| UI-15 | V2, vers 00:48 | Mettre davantage d’espace au-dessus d’un groupe. | Séparer les sections entre elles plus fortement que le titre et son contenu : identité de la plante, emplacement, entretien, historique. |
| UI-16 | V2, 00:51 | Adoucir les couleurs en mode sombre. | Si un mode sombre existe ou est demandé, concevoir ses surfaces et accents dédiés. Ne pas inverser simplement les couleurs et ne pas confondre sombre et contraste élevé. |
| UI-17 | V2, 00:54 | Aligner les chiffres à droite. | Dans les tableaux ou listes de mesures, aligner à droite les nombres comparables et harmoniser les unités. Cette règle ne concerne pas tous les nombres isolés. |
| UI-18 | V2, 00:57 | Définir l’espacement à partir du plus petit élément. | Dans une carte statistique, rapprocher un libellé de sa valeur pour préserver leur relation. Utiliser une échelle d’espacement commune au lieu de marges arbitraires. |
| UI-19 | V2, 01:00 | Associer une action à un état vide. | Collection vide : « Ajouter ma première plante ». Aucun résultat de filtre : « Réinitialiser les filtres ». Pour les soins tous effectués, un message de réussite peut suffire : ne pas inventer une tâche. |
| UI-20 | V2, 01:03 | Rendre le CTA principal nettement visible et plus grand. | Donner une présence claire à l’action principale de l’écran ou de la section. Éviter d’agrandir tous les boutons ou de créer plusieurs actions dominantes concurrentes. |

### Nuances d’application

- UI-04 et UI-12 se complètent : adapter les neutres à l’univers vert de Phytolie plutôt que copier les bleus des exemples.
- UI-02 et UI-13 portent sur l’équilibre visuel. Elles ne justifient pas une police trop petite ou une zone tactile réduite.
- UI-07 ne demande pas des ombres partout.
- UI-16 est conditionnelle : créer un mode sombre complet dépasse une simple correction de couleurs si cette fonctionnalité n’existe pas.
- UI-19 doit conduire à une action pertinente pour la situation, pas à un bouton ajouté mécaniquement.

## 6. V3 — Les 4 règles de couleur

La vidéo présente la règle de composition 60–30–10, puis quatre conseils. Les proportions sont ici traitées comme un repère visuel, pas comme des quotas de pixels à mesurer sur chaque écran.

| ID | Repère vidéo | Conseil vidéo | Adaptation Phytolie |
| --- | --- | --- | --- |
| COL-01 | V3, 00:24–00:27 | La dominante, les « 60 », correspond au fond. | Utiliser un fond calme qui porte l’ambiance botanique sans concurrencer les photos et les tâches. |
| COL-02 | V3, 00:30–00:36 | Les « 30 » sont une nuance de la dominante. | Distinguer les cartes, champs et surfaces secondaires avec des neutres proches, plus clairs ou plus sombres selon leur fonction. |
| COL-03 | V3, 00:39–00:42 | Les « 10 » correspondent à la couleur de marque. | Réserver le vert soutenu aux actions et repères importants. Éviter de saturer toutes les surfaces de la même couleur d’accent. |
| COL-04 | V3, 00:45 | Vérifier la hiérarchie en plissant les yeux. | En regardant une capture à petite taille ou floutée, vérifier que l’action principale et la structure ressortent. Ce test visuel ne remplace pas les contrôles de contraste. |

Les exemples Pinterest et PayPal visibles autour de 00:09–00:15 illustrent une dominante neutre et un accent de marque limité. Ils ne constituent pas une proposition de palette pour Phytolie.

## 7. Base réelle du projet consulté

Sources locales lues dans le projet `C:\Users\33634\OneDrive\Bureau\Nathan_tek\Phytolie` :
- `src/shared/ui/appearance.ts` : palette normale et palette de contraste élevé.
- `src/shared/ui/theme.ts` : polices éditoriales, adaptation des styles et préférences de lisibilité.
- `src/shared/ui/ActionButton.tsx` : bouton partagé.
- `src/app/AppHeader.tsx` : navigation et menu.

Ces observations correspondent aux fichiers consultés lors de la rédaction. Revalider leur contenu avant toute implémentation ultérieure.

### Palette existante à préserver comme point de départ

Source : `src/shared/ui/appearance.ts`.

| Token | Valeur lue | Usage proposé dans le guide |
| --- | --- | --- |
| `paper` | `#F6F7F2` | Fond général |
| `surface` | `#FFFFFF` | Cartes et champs |
| `sage` | `#E5EDDF` | Surface secondaire et sélection légère |
| `forest` | `#284D3B` | Action principale |
| `olive` | `#34553F` | Marque et éléments structurants |
| `ink` | `#213B2D` | Texte principal |
| `muted` | `#52604F` | Texte secondaire |
| `line` | `#84917D` | Séparateurs à vérifier selon les surfaces |
| `terracotta` | `#9B4D34` | Accent secondaire, à utiliser avec un rôle cohérent |
| `onTerracotta` | `#FFFFFF` | Texte prévu sur terre cuite |

Le rôle proposé ne constitue pas un audit de tous les usages actuels. La palette de contraste élevé doit rester indépendante. La terre cuite ne doit pas servir simultanément de décoration, d’avertissement et de suppression sans distinction explicite.

### Éléments déjà présents à conserver

- Le bouton partagé a une hauteur minimale de **48** unités React Native, un padding horizontal de **20** et vertical de **13**. Ne pas diminuer sa cible pour copier une vidéo.
- Les boutons possèdent déjà un rôle accessible et un état désactivé.
- Le système de styles prend en compte le contraste élevé, une police simplifiée et les métriques de lisibilité.
- Le menu utilise déjà la préférence `reduceMotion` pour son animation.
- Les polices éditoriales et l’univers botanique sont des éléments existants, pas des problèmes démontrés par les vidéos.

## 8. Proposition d’application par écran

Cette section propose des changements à examiner ; elle ne décrit pas des défauts vérifiés dans chaque écran.

| Zone | Travail proposé | Règles associées |
| --- | --- | --- |
| Collection | Clarifier le titre, les filtres, les informations de carte et l’ajout ; prévoir un état vide adapté. | UI-01, UI-03, UI-15, UI-19, UI-20, UX-09 |
| Détail d’une plante | Organiser identité, emplacement, besoins et historique ; isoler les actions destructives. | UI-05, UI-10, UI-15, UX-02 |
| Tâches et soins | Rendre les échéances et actions faciles à parcourir ; afficher les états en cours, réussi et échoué. | UX-01, UX-07, UX-08, UX-10, UI-14 |
| Ajout et modification | Libellés persistants, sections espacées, action principale explicite, erreurs près des champs. | UI-01, UI-11, UI-13, UI-14, UI-15 |
| Plan du logement | Préserver la visibilité des plantes, de la sélection et des outils utiles. Les animations ne doivent pas gêner le placement. | UX-06, UX-07, UX-08, UX-09 |
| Délégation | Mettre en évidence la personne, la période et l’état de l’invitation ; confirmer réellement l’envoi. | UX-01, UX-10, UI-14 |
| Préférences et compte | Grouper les options par fonction et conserver les réglages d’accessibilité. | UX-09, UI-08, UI-11, UI-15 |
| Navigation | Rendre l’état actif identifiable ; garder les actions fréquentes accessibles. | UX-07, UX-08, UX-09, UI-12 |

### Retour d’une action asynchrone

Exemple proposé pour l’enregistrement d’un soin :
1. L’appui reçoit un retour visuel immédiat.
2. Le bouton indique le traitement en cours et empêche les soumissions en double.
3. La réussite réelle produit un message comme « Soin enregistré ».
4. L’échec conserve les informations saisies et offre une nouvelle tentative.
5. Le message reste compréhensible sans animation ni couleur seule.

Une animation de réussite ne doit jamais masquer une requête échouée. Les mises à jour optimistes sont réservées aux actions dont la restauration est maîtrisée ; elles ne sont pas imposées pour les invitations, suppressions ou changements de sécurité.

## 9. Conventions d’implémentation proposées

Les valeurs ci-dessous sont des choix de départ pour Phytolie, **pas des valeurs dictées par les vidéos**.

- Centraliser les couleurs, espacements et styles de texte dans le système de thème existant.
- Utiliser une échelle d’espacement courte, par exemple **4, 8, 12, 16, 24 et 32** unités.
- Conserver une hiérarchie typographique limitée : titre de page, titre de section, corps, libellé et métadonnée.
- Garder un corps de texte en graisse normale ; distinguer les titres par une combinaison mesurée de taille, graisse et espacement.
- Préserver les cibles tactiles existantes de 48 unités sur les contrôles principaux.
- Pour les animations retenues, commencer par des transitions brèves, par exemple **120–200 ms**, puis ajuster sur appareil.
- En mode réduction des animations, supprimer pulsations, flous et déplacements non nécessaires et conserver le retour textuel.
- Préférer une transition native déjà disponible à une nouvelle bibliothèque.
- Ne pas transposer directement du CSS Web dans React Native : vérifier les propriétés et leur disponibilité par plateforme.
- Ne pas coder en dur des couleurs dans un écran au détriment de la palette de contraste élevé.

### Ordre conseillé

1. **Lisibilité et clarté** : paragraphes, libellés, groupes, CTA, états vides.
2. **Cohérence partagée** : boutons, couleurs, espacements, titres et navigation.
3. **Retours fonctionnels** : états de chargement, succès et erreur.
4. **Finitions** : transitions et ombres utiles.
5. **Optionnel** : révélations par masque, transitions partagées et mode sombre selon le périmètre réel.

## 10. Vérification avant livraison

- [ ] Chaque changement résout un besoin observé et référence au moins une règle pertinente.
- [ ] Les paragraphes longs restent lisibles et alignés à gauche.
- [ ] Les champs ont un libellé persistant et accessible.
- [ ] Une action principale se distingue dans chaque contexte sans concurrents inutiles.
- [ ] Les suppressions sont séparées des actions usuelles.
- [ ] Les états vides offrent une suite utile lorsque nécessaire.
- [ ] Les valeurs comparables et leurs unités sont alignées de façon cohérente.
- [ ] La palette verte, les photos et les éléments éditoriaux restent cohérents.
- [ ] Le mode contraste élevé et les réglages de texte restent fonctionnels.
- [ ] Le rendu résiste aux noms de plantes longs et au grossissement du texte.
- [ ] Les contrôles ne deviennent pas plus petits ou moins accessibles.
- [ ] Chargement, réussite, échec et nouvelle tentative ont été vérifiés sur les parcours modifiés.
- [ ] La réduction des animations supprime les effets non essentiels.
- [ ] La navigation au clavier et les états de focus sont vérifiés sur le Web.
- [ ] Le rendu a été inspecté sur un petit écran mobile et une fenêtre Web large.
- [ ] Les commandes prévues par le projet, dont `npm run typecheck` et les tests adaptés, ont été exécutées lors de l’implémentation.
- [ ] Aucun changement de stockage, d’API ou de sécurité n’a été introduit seulement pour la présentation.

## 11. Consigne courte à utiliser dans VS Code

> Lis `docs/design-guidelines.md` et les instructions du dépôt. Audite l’interface actuelle de Phytolie et applique les conseils pertinents de ce guide, d’abord dans les composants partagés, puis dans les écrans concernés. Préserve l’identité botanique, les fonctionnalités, les données et les préférences d’accessibilité. Distingue les améliorations nécessaires des effets facultatifs, vérifie le rendu mobile et Web et exécute les contrôles adaptés. Termine par les changements réalisés, les vérifications effectuées et les règles écartées avec leur raison.

