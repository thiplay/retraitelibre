# Socle médias : règles du projet

Un seul code (`src/`), un dossier par site (`sites/<nom>/`). Premier site : `retraitelibre`.

```
sites/<nom>/site.json   nom, URL, rubriques, textes d'accueil, éditeur, redirections, GA4
sites/<nom>/theme.css   polices et couleurs
sites/<nom>/content/    un article = un fichier .md (nom du fichier = URL)
sites/<nom>/photos/     images d'origine, le site crée les versions légères
```

- `SITE=<nom> npm run dev` : tout est visible, y compris brouillons et articles programmés.
- `npm run build` : contrôle (`scripts/verifier.mjs`) puis construction. Une erreur bloque.
- **Programmer un article :** mettre une date future dans `date`. Il sort au premier build après cette date (`.github/workflows/publication.yml`, chaque matin).
- **Lancer le site :** `enConstruction: false`. Avant cela, tout est en noindex. Impossible tant que les mentions légales sont incomplètes.
- Ne jamais changer l'URL d'un article en ligne sans l'ajouter à `redirections`.
- Astro et son compilateur sont épinglés : une version plus récente (7.5.3) a été bloquée par le contrôle d'applications Windows du poste de développement.

## Contenu
- La réponse d'abord. Le champ `essentiel` donne 3 à 5 réponses courtes, tirées de l'article.
- Rien d'inventé. Info manquante entre crochets et `brouillon: true`. Chiffres d'argent, de droit ou de santé : source officielle dans `sources`.
- Une intention de recherche = une page. Enrichir l'existante plutôt qu'en créer une deuxième.
- `updated` ne change qu'après une vraie mise à jour. Pas de faux auteur, pas de faux avis.
- Pas d'image générée par IA présentée comme une vraie photo. Chaque photo a sa ligne dans `photos/CREDITS.md` et sa description dans `imageAlt`.
- Lien rémunéré : champ `offre` (mention et `rel="sponsored"` automatiques). Article payé : champ `partenaire`.
- Encadré de fin d'article : `contact` dans site.json par défaut, ou `action` (titre, texte, bouton, lien) dans une rubrique. Il s'efface si l'article a une `offre`.

## Choix de gabarit et preuves
Pages consultées le 23 décembre 2026. Une étude guide un choix, elle ne garantit pas un résultat sur ce site : à confirmer avec les données réelles.

| Choix | Appui | Limite |
|---|---|---|
| Texte de 19 px environ, bouton « Agrandir le texte », grandes zones cliquables | [NN/g, utilisateurs âgés](https://www.nngroup.com/articles/usability-for-senior-citizens/) : 123 participants de 65 ans et plus, 2001-2019 ; petits textes et petites cibles posent des problèmes récurrents | La taille exacte est notre choix |
| Boutons de 44 px et plus | [W3C, WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) : 24 px minimum (AA), 44 px conseillés pour les commandes importantes | |
| Lignes d'environ 68 caractères | [Baymard](https://baymard.com/blog/line-length-readability) : 50 à 75 caractères | Tests e-commerce |
| Menu visible sur ordinateur, bouton « Menu » en toutes lettres sur mobile, 5 portes d'entrée visibles sur l'accueil | [NN/g, navigation cachée](https://www.nngroup.com/articles/hamburger-menus/) : 179 participants ; navigation utilisée dans 27 % des cas si cachée, 48 % si visible (ordinateur) | Étude de 2016, tous âges |
| Sommaire dans la colonne de gauche, retour au sommaire sur mobile, liens soulignés, mêmes mots que les titres | [NN/g, sommaires](https://www.nngroup.com/articles/table-of-contents/) | Recommandations, pas de taille d'échantillon |
| Intertitres parlants, listes, hubs regroupés par besoin | [NN/g, lecture en diagonale](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/) : la lecture par intertitres est la plus efficace | Le regroupement par besoin est notre déduction |
| Contact visible en haut de chaque page | [NN/g, confiance](https://www.nngroup.com/articles/trustworthy-design/) : afficher les coordonnées bien en vue | Article de 2016 |
| Pas de pop-up ; offre après le contenu, jamais au milieu | NN/g, utilisateurs âgés : publicités intrusives évitées | Effet sur les revenus à mesurer |
