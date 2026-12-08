# Journal des changements – grande passe de décembre 2026

Le contenu du cours, son déroulé et les illustrations n'ont pas changé. Chaque page a été vérifiée avant et après : captures d'écran (ordinateur, tablette, téléphone), console, et un parcours complet de l'activité I_3 (QCM, glisser-déposer, conclusion, pop-up de fin, page suivante).

## Ce qui change pour toi

### Nouveaux fichiers
- `modeles/modeles.html` : le catalogue de tous les blocs (HTML à copier, attributs `data-…`, humeurs de Berny, règles d'accessibilité). C'est le mode d'emploi pour les 10 prochains chapitres.
- `modeles/page_vierge.html` : une page prête à copier dans `chap_N/`.
- `accueil.html` : le plan se construit tout seul depuis `cours.js`.

### Pour un nouveau chapitre
1. Remplis le chapitre dans `cours.js`.
2. Copie `page_vierge.html`.
3. Colle les blocs de `modeles.html`.

Tu n'as pas de JavaScript à écrire.

## Textes
- **Orthographe** : une trentaine de corrections. Exemples : « pluieurs type », « certain principe », « colletée », « gaz a effet », « voir plus du tout », « Eviter », « chaine », « connaitre », « plus durable, réparables », « modèle d'affaire » devenu « modèle d'affaires », la parenthèse en trop dans « DPP) », le guillemet en trop dans « "L'analyse des étapes », « avant projet ».
- **Écriture neutre** : les formes avec point médian et les masculins génériques sont remplacés par des formes neutres. Exemples :
  - « la clientèle »
  - « la personne qui… »
  - « l'équipe de conception »
  - « ingénierie », « design produit », « ateliers de réparation », « filière de recyclage »
  - « je me lance ! » à la place de « je suis prêt·e ! »
  - « On attaque ta deuxième mission ? »
  - « Ça me chagrine un peu… » pour Andréa
  - « j'hésite encore… »
  - « Les documents de ton analyse » à la place de « votre »
- ⚠️ **Écarts avec le PDF de la prof** :
  - Le titre « Deviens le héros de ton projet » est devenu « Prends les commandes de ton projet ».
  - « recruté·e » est devenu « Tu viens de rejoindre l'équipe ».
  - Les étiquettes des acteurs sont devenues « Les achats », « La coordination logistique », « La clientèle », « Le recyclage ».

  Pour revenir en arrière, il suffit de retaper la phrase.
- **Laissé tel quel, à vérifier** :
  - Dans la fiche 4, « Analyser → cadrer → définir les critères » suit le PDF, mais l'ordre de la démarche est A puis B.
  - En III_3, « source : à compléter ».

## Conclusions
Il n'y a plus qu'une seule forme : une pastille rose « conclusion », puis le texte en gras, sans encadré.

Pages concernées :
- I_2, II_3, III_1, III_2, III_3, III_4 : les anciens encadrés roses de fin de page.
- III_6 : la section « Conclusion ».
- II_1 : la conclusion de la scène du vélo.
- I_3, II_2, II_4 et IV_3 : les conclusions d'activité. La bulle de Berny est gardée.

Classes : `.conclusion` et `.pastille_conclusion`, plus `.conclusion_activite` pour les activités.

## Berny
- **Humeurs** :
  - `attente` : accueil, consignes.
  - `aide` : rappels et conseils.
  - `plus_loin` : « pour aller plus loin ».
  - `bravo` : fins de partie.
  - `triste` : réponses pas encore attendues.

  Une humeur pas encore dessinée dans `berny.riv` joue « attente ». Avant, Berny restait invisible : c'était le cas de bravo, triste et plus_loin.
- **Carapace** : elle suit la place du chapitre dans `cours.js` (1er = chewing-gum, 2e = noix de coco, 3e = pot de confiture, 4e = tasse, 5e = coquille violette, 6e = cornet, 7e = gobelet, 8e = pot de fleur, 9e = canette, 10e = coquille verte). Les chapitres peuvent être déplacés librement dans la liste : leur numéro et leur carapace suivent. On peut forcer une carapace par son nom (`carapace: 'tasse'`). Les `data-chapitre="4"` ont été retirés des canvas. Une intro pas encore dessinée (ex. `entree_c03`) est passée : Berny attend et le texte apparaît.
- **Intros « arrivée » (c02, c03, c06, c09)** : elles finissent sur « repos » sans événement « fin », avec Berny plus petit et décalé. Elles se terminent maintenant 1,8 s après l'arrivée sur « repos » (au lieu d'attendre la sécurité de 20 s), et Berny regrandit en douceur jusqu'à sa taille d'attente au lieu de sauter. Réglage : `intro_reduite` dans berny.js (0,7 et décalage mesurés sur c06 et c09).
- **Pop-ups de fin** (« voir la fiche synthèse ») : sans Berny, seulement le dessin de la fiche à gauche (I_3, II_4, III_6, comme I_2).
- **Pop-ups mascotte** : plus de débordement (`overflow: hidden`).
- **IV_3** : `rive.js` n'y était pas chargé, donc les Berny de cette page ne pouvaient pas apparaître. C'est corrigé.

## Code
- **En-têtes des pages** : le même ordre partout (couleurs, style, CSS de la page, mobile ; puis rive, cours, berny, script, memoire, dessins, scripts de la page). Sur les pages IV, berny.js était chargé après script.js, et memoire.js manquait sur la page V.
- **`cours.js`** :
  - La page `chap3_IV_4.html`, qui n'existe pas, est retirée. Le bouton « passer à la suite » de IV_3 menait vers une page introuvable.
  - Petites mises en forme : « Activité : … », « 5 min ».
- **`style.css`** :
  - Le bloc de l'écran Berny était copié 4 fois : une seule copie est gardée.
  - Les règles tablette sont regroupées dans mobile.css.
- **Déplacement des fenêtres** : une seule façon de faire pour tout le cours, à la souris, au doigt et aux flèches du clavier.
- **Commentaires** : il ne reste que les titres de sections et les notes de travail (« DESSIN À CRÉER »…). Les explications sont dans `modeles.html`.
- **Dessin manquant** (par exemple ordinateur.svg) : il ne laisse plus de vide. C'était le décalage de la 1re question en II_4.

## Avancement
- Les parties faites sont gardées (navigateur, et Moodle par le SCORM) :
  - Les étoiles et les traits épais de la barre verticale restent d'une séance à l'autre.
  - Une partie de cours compte comme faite quand on clique sur « passer à la suite » sur sa dernière page.
  - Une activité compte comme faite à sa fin.
- On peut revenir à une partie faite d'un clic ou au clavier.

## Tablette et téléphone (`mobile.css`, chargé en dernier)
- **Téléphone** :
  - Les boutons ronds passent en barre en haut de l'écran.
  - Les onglets des chapitres et la barre verticale sont masqués (la barre rose reste).
  - Les titres sont plus compacts et le texte prend toute la largeur.
  - Les tableaux défilent sur le côté.
  - Le mini schéma des étapes est masqué.
- **Écrans tactiles** : pas d'infobulles ni d'effets de survol qui restent affichés.

## Accessibilité
- Un lien « Aller au contenu » sur toutes les pages.
- Les galeries de dessins et les schémas s'ouvrent avec Tab puis Entrée. Échap ferme la fenêtre et rend le focus au dessin.
- Les infobulles des boutons ronds s'affichent aussi au clavier.
- Glisser-déposer au clavier : chaque carte choisie ou posée est annoncée aux lecteurs d'écran.
- Les ronds rouges « fermer » ont une zone de clic plus grande (même apparence).
- La pop-up des dessins est annoncée comme une fenêtre, et son rond rouge est un vrai bouton.

## Non touché
- `scorm.js` : seuls les commentaires ont changé. PAGE_DE_DEPART pointe toujours sur chap3_IV_1.html.
- `script_chargement_supabase.js` : aucune page ne l'utilise.
- `rive/`.
