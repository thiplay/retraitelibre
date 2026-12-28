# Socle médias : règles du projet

Un seul code (`src/`), un dossier par site (`sites/<nom>/`). Premier site : `retraitelibre`.

```
sites/<nom>/site.json   nom, URL, rubriques, textes d'accueil, éditeur, redirections, GA4
sites/<nom>/theme.css   polices et couleurs (polices.ts : celles à précharger)
sites/<nom>/nom.svg     lettrage du logo, facultatif (sinon : police des titres). nom-mobile.svg : version sur deux lignes
sites/<nom>/content/    un article = un fichier .md (URL : `meta.url`, sinon le nom du fichier)
sites/<nom>/auteurs/    une fiche .yml par personne qui signe, reliée par `publication.auteur` (vide : la rédaction). Sa page `/auteur/<fichier>` se crée à la sortie de son premier article. `principal: true` : présente dans l'encart de « À propos »
sites/<nom>/photos/     images d'origine, le site crée les versions légères
```

- `SITE=<nom> npm run dev` : tout est visible, y compris brouillons et articles programmés.
- `npm run build` : contrôle (`scripts/verifier.mjs`) puis construction. Une erreur bloque.
- **Programmer un article :** mettre une date future dans `publication.date`, avec l'heure et le fuseau (`2027-01-15T09:30:00+01:00`). Le Worker relance le site dans les 5 minutes (`worker/publication.js`, secret `DEPLOY_HOOK` à créer dans Cloudflare). Secours : un build chaque matin (`.github/workflows/publication.yml`).
- **Planning :** `/planning` montre les articles programmés et les brouillons (`worker/planning.js`). Protégé par le secret `PLANNING_CODE`, à créer dans Cloudflare. Ne jamais écrire ces titres dans `dist`.
- **Lancer le site :** `enConstruction: false`. Avant cela, tout est en noindex. Impossible tant que les mentions légales sont incomplètes.
- **Réseaux sociaux :** adresses dans `reseaux` (site.json). Affichés en pied de page, donc partout. Adresse manquante : lien provisoire avant le lancement, puis blocage de la mise en ligne. Pas dans le menu ni avant l'article : ils feraient sortir le lecteur.
- **Formulaire de contact :** `src/pages/contact.astro` envoie à `worker/contact.js`, qui écrit à `contact.email` (site.json). Côté Cloudflare : domaine activé dans Email Service (Email Sending) et adresse de destination vérifiée. `npm run preview` n'envoie rien.
- **Qui parle :** le site parle au nom de `nom` (« Retraite Libre utilise… »). La société éditrice n'est nommée que dans les mentions légales.
- **Search Console :** validation par enregistrement DNS chez Cloudflare (propriété de domaine), à conserver ensuite. Rien à ajouter au code ni au bandeau. Le bandeau ne sert qu'à Google Analytics (`ga4`).
- **Accueil :** textes et photos dans `accueil` (site.json). `aide` et `cles` sont facultatifs ; `joindre` mène au formulaire. Ne pas y parler du financement du site (choix du client).
- **Ranger un article :** `classement.section: <id>` dans l'article (id du groupe dans site.json). Il s'y place seul à sa sortie. `slugs` sert à choisir l'ordre à la main ; le premier du premier groupe est le guide « Pour commencer ».
- **Éditeur Pages CMS (à l'essai) :** réglages dans `.pages.yml`, écrits par `npm run cms` à partir des `site.json`. À relancer après un changement de rubrique ou de section, et après `nouveau-site`. L'en-tête d'un article suit les volets du formulaire : `image`, `classement`, `publication`, `meta` ; le code lit des champs simples (`src/content.config.ts` et `aplatir()` dans `src/data/adresse.mjs`, à garder d'accord). L'éditeur refuse un title de plus de 65 caractères et une meta description de plus de 160. La meta description est facultative : vide, la balise n'est pas écrite. Photo envoyée depuis l'éditeur : l'original reste dans `photos/` (10 Mo au maximum), le site en sert des versions WebP recadrées ; 1 200 px de large au minimum.
- **Version test à faire relire :** dossier `relecture/` et `wrangler.relecture.jsonc`, Worker séparé, sur le compte Cloudflare de test (branche `essai/pages-cms`). Il sert le site construit derrière un code (`ACCES_CODE`, pour le client) et ajoute l'outil de commentaires au moment de l'envoi : `dist` et le Worker du site final n'en contiennent rien. `RETOURS_CODE` ouvre en plus `/_relecture/retours` (liste, traité, suppression). Essai local : `npm run build` puis `npm run relecture`. Une fois la relecture finie, supprimer ce Worker dans Cloudflare supprime aussi les commentaires.
- **Pagination :** réglée par `pagination` (site.json). Au-delà de 6 guides, une section a sa page `/rubrique/section` ; au-delà de 24, les listes ont des pages numérotées. Ne plus changer un id de section une fois sa page en ligne.
- Ne jamais changer l'URL d'un article en ligne sans l'ajouter à `redirections`.
- Astro et son compilateur sont épinglés : une version plus récente (7.5.3) a été bloquée par le contrôle d'applications Windows du poste de développement.

## Contenu
- La réponse d'abord. Le champ `essentiel` donne 3 à 5 réponses courtes, tirées de l'article.
- Rien d'inventé. Info manquante entre crochets et `publication.brouillon: true`. Chiffres d'argent, de droit ou de santé : source officielle dans `sources`.
- Une intention de recherche = une page. Enrichir l'existante plutôt qu'en créer une deuxième.
- `publication.updated` ne change qu'après une vraie mise à jour. Pas de faux auteur, pas de faux avis.
- Pas d'image générée par IA présentée comme une vraie photo. Chaque photo a sa ligne dans `photos/CREDITS.md` et sa description dans `image.alt`.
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
| Sommaire dans la colonne de gauche, retour au sommaire sur mobile, liens colorés sans soulignement, mêmes mots que les titres | [NN/g, sommaires](https://www.nngroup.com/articles/table-of-contents/) ; [NN/g, liens](https://www.nngroup.com/articles/guidelines-for-visualizing-links/) : soulignement facultatif dans une liste de liens identifiée | Le premier guide conseille de souligner : choix de lisibilité, à vérifier avec les clics. Recommandations de 2023 ; [petite étude liée](https://www.nngroup.com/articles/in-page-links-content-navigation/) : 9 lecteurs sur 11 se sont servis des liens internes |
| Intertitres parlants, listes, hubs regroupés par besoin | [NN/g, lecture en diagonale](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/) : la lecture par intertitres est la plus efficace | Le regroupement par besoin est notre déduction |
| Haut de page court : les autres choix se voient sans défiler | [NN/g, défilement](https://www.nngroup.com/articles/scrolling-and-attention/) : 120 participants, 57 % du temps de lecture dans le premier écran ; [grandes images d'en-tête](https://www.nngroup.com/articles/illusion-of-completeness/) : elles font croire que la page s'arrête là | Études de 2016 et 2018, pas propres aux pages rubriques |
| Menu qui s'efface en descendant et revient en remontant, animation de 0,3 s, fond opaque | [NN/g, en-têtes fixes](https://www.nngroup.com/articles/sticky-headers/) | Conseils de 2021, sans chiffres d'étude |
| Pied de page en groupes titrés (guides, qui sommes-nous, réseaux), infos légales à part, deux niveaux au plus | [NN/g, pieds de page](https://www.nngroup.com/articles/footers/) ; [Baymard](https://baymard.com/research-articles/footer-links-ecommerce) : liens séparés visuellement et regroupés sous un titre | Articles de 2019 ; Baymard porte sur l'e-commerce |
| Formulaire de contact : 3 champs sur une colonne, libellés au-dessus, pas de texte grisé dans les champs, erreurs écrites sous le champ, saisie conservée | [NN/g, formulaires](https://www.nngroup.com/articles/web-form-design/) : dans une étude citée (CHI 2014), 78 % d'envois sans erreur du premier coup avec ces règles, 42 % sans ; [NN/g, textes grisés](https://www.nngroup.com/articles/form-design-placeholders/) | Tous âges |
| Contact visible en haut de chaque page | [NN/g, confiance](https://www.nngroup.com/articles/trustworthy-design/) : afficher les coordonnées bien en vue | Article de 2016 |
| Pas de pop-up ; offre après le contenu, jamais au milieu | NN/g, utilisateurs âgés : publicités intrusives évitées | Effet sur les revenus à mesurer |
