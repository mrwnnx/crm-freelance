# CRM Freelance — Design system (extrait de Figma)

Fichier Figma : https://www.figma.com/design/fskdi4bK7W9gODCwKrSWO5/CRM-Freelance
Direction : **monochrome**, encre presque noire comme couleur d'action, gris neutres, statuts en couleurs douces. Contenu dans un **panneau blanc arrondi** posé sur un fond gris, sidebar sur le fond gris.

## 1. Couleurs (variables CSS)

À placer dans `src/index.css`. Le thème sombre s'applique avec `.dark` sur `<html>` (et suit `prefers-color-scheme` par défaut).

```css
:root {
  --bg-page: #F7F7F7;      --bg-surface: #FFFFFF;   --bg-muted: #F2F2F3;
  --border: #EBEBEC;       --border-strong: #DCDCDE;
  --text: #141416;         --text-secondary: #86868C; --text-on-accent: #FFFFFF;
  --accent: #141416;       --accent-hover: #2C2C30;  --accent-soft: #EDEDEE;
  --danger: #D23B3B;       --danger-soft: #FCEDED;
  --warning: #B7791F;      --warning-soft: #FBF3DE;
  --success: #2F8A4C;      --success-soft: #E5F4E9;
  --info: #2F6FB0;         --info-soft: #E7F0FA;
  --space: #366EFF;        --text-on-space: #FFFFFF;  /* identiques en sombre */
}
.dark {
  --bg-page: #0F0F10;      --bg-surface: #18181A;   --bg-muted: #222225;
  --border: #2A2A2E;       --border-strong: #3A3A3F;
  --text: #F4F4F5;         --text-secondary: #9A9AA2; --text-on-accent: #111113;
  --accent: #F4F4F5;       --accent-hover: #FFFFFF;  --accent-soft: #2A2A2E;
  --danger: #F87171;       --danger-soft: #3A1C1C;
  --warning: #F5C451;      --warning-soft: #3A2E12;
  --success: #5BD38A;      --success-soft: #16301F;
  --info: #7DB4EE;         --info-soft: #16283B;
}
```
Mappe ces variables dans Tailwind 4 (`@theme inline { --color-page: var(--bg-page); … }`) et dans les variables shadcn (`--background`, `--primary`, etc.).

Usage des statuts :
| Sens | Couleur |
| --- | --- |
| Client, gagné, intéressé, charges couvertes | success / success-soft |
| Prospect, info, focus clavier | info / info-soft |
| Aujourd'hui, pas de réponse, avertissement | warning / warning-soft |
| En retard, perdu, refus, supprimer | danger / danger-soft |
| Neutre (date à venir, pas de relance, source) | bg-muted + text-secondary |
| Connexion avec le compte Space (bleu du site Space Academy) | space / text-on-space |

## 2. Typographie — Inter (`@fontsource-variable/inter`)
| Style | Taille / interligne | Graisse | Usage |
| --- | --- | --- | --- |
| Display | 26 / 32, -0.5 px | 600 | Chiffres clés |
| Titre 1 | 20 / 28, -0.3 px | 600 | Titre de page (« Bonjour Marwen », « Pipeline ») |
| Titre 2 | 15 / 22, -0.1 px | 600 | Titre de section, de carte, de fenêtre |
| Texte | 13 / 20 | 400 | Texte courant, champs |
| Texte fort | 13 / 20 | 500 | Noms, boutons, valeurs |
| Petit | 12 / 16 | 400 | Sous-titres, métadonnées (text-secondary) |
| Légende | 11 / 14, +0.2 px | 500 | En-têtes de tableau en MAJUSCULES, libellés |

## 3. Espacements et rayons
- Espacements : 4, 8, 12, 16, 20, 24, 32, 40 px.
- Rayons : `sm` 6 px (badges), `md` 10 px (boutons, champs, cartes kanban), `lg` 14 px (panneaux, fenêtres, cartes), `full` (avatars, pastilles).
- Bordures 1 px `--border`. Ombres très légères, seulement pour fenêtres, menus et cartes en déplacement.

## 4. Mise en page
- **Desktop ≥ 1024 px** : fond `--bg-page`, sidebar 240 px (logo « C » carré noir + « CRM Freelance », recherche rapide, sections « Suivi » : Aujourd'hui (badge rouge = relances en retard), Pipeline, Contacts ; « Pilotage » : Tableau de bord, Modèles — **masquer ces deux entrées dans le MVP** ; en bas : Réglages + profil avec prénom et email). Contenu : panneau `--bg-surface`, marge 8 px, rayon 14 px, padding 32 px.
- **Tablette 768–1023 px** : sidebar réduite à 56 px (icônes seules).
- **Mobile < 768 px** : barre d'onglets en bas (Aujourd'hui, Pipeline, Contacts, Réglages), bouton flottant « + » noir 56 px en bas à droite, fenêtres en feuilles qui montent du bas.

## 5. Composants (comportement attendu)
| Composant | Spécification |
| --- | --- |
| Bouton | Hauteur 34 px (M) / 28 px (S), rayon 10, Texte fort. Variantes : **Primaire** (fond accent, texte on-accent), **Secondaire** (fond surface, bordure), **Fantôme** (sans fond), **Danger** (fond danger). États : survol (primaire → accent-hover, autres → bg-muted), appui (bg plus foncé, scale 0.98), focus clavier (anneau 3 px `--info` à l'extérieur), désactivé (opacité 40 %), chargement (icône qui tourne + libellé « Enregistrement… »). Icône 16 px à gauche optionnelle. |
| Bouton icône | 32 × 32, rayon 10, bordure, icône 16 px, `aria-label` obligatoire. |
| Champ | Libellé Légende au-dessus, hauteur 38 px, rayon 10, bordure `--border`. Focus : bordure 1.5 px `--accent`. Erreur : bordure `--danger` + message rouge en dessous. Aide en text-secondary sous le champ. |
| Badge | Hauteur 20 px, rayon 6, Légende ; tons : neutre, info, warning, danger, success. |
| Avatar | Cercle `--bg-muted`, initiales (2 lettres) Légende text-secondary ; 32 px (M) et 48 px (L). |
| Ligne de relance | Barre verticale 3 px à gauche (rouge / orange / gris selon l'échéance), avatar, nom + « projet · note », échéance colorée, boutons icônes WhatsApp et Email, bouton « Fait » (icône check), bouton fantôme « Reporter » (icône horloge). |
| Carte opportunité | Fond surface, rayon 10, padding 12 ; titre Texte fort + « … » ; « contact · entreprise » Petit secondaire ; ligne bas : montant Texte fort, probabilité Petit, badge relance à droite. Colonne kanban : fond `--bg-muted`, rayon 14, largeur 280 px, en-tête nom + compteur + total à droite, « + Ajouter » en bas. En déplacement : rotation -2°, ombre portée ; emplacement de dépôt en pointillés. |
| Ligne de tableau | Hauteur 48 px, séparateur 1 px ; survol `--bg-muted` ; ligne entière cliquable ; chevron à droite. |
| Fenêtre (dialog) | Largeur 560 px, rayon 14, titre Titre 2 + sous-titre Petit, croix en haut à droite ; pied gris `--bg-muted` avec Annuler (secondaire) + action (primaire avec icône check). Voile noir 40 %. Sur mobile : feuille plein largeur avec poignée. |
| Puces de choix | Boutons arrondis (rayon full) avec bordure ; sélectionnée = fond accent-soft + bordure accent. Utilisées pour type d'échange, résultat, prochaine relance. |
| Toast | Fond accent (noir), texte on-accent, action à droite (« Annuler »), en bas au centre, 5 s. |
| État vide | Pastille ronde 48 px `--bg-muted` avec icône, Titre 2, phrase Petit secondaire centrée, bouton primaire + lien. |

Icônes : `lucide-react`, trait 1.75, 16 px (18 px dans la navigation). Correspondances : Aujourd'hui `CalendarCheck`, Pipeline `Columns3` / `KanbanSquare`, Contacts `Users`, Tableau de bord `BarChart3`, Modèles `MessageSquareText`, Réglages `SlidersHorizontal`, WhatsApp `MessageCircle`, Email `Mail`, Fait `Check`, Reporter `Clock`, Recherche `Search`, Plus `Plus`.

## 6. Captures de référence (`docs/ecrans/`)
| Fichier | Écran | Nœud Figma |
| --- | --- | --- |
| desktop/01-connexion.png | Connexion | 55:5355 |
| desktop/02-creer-un-compte.png | Créer un compte | 55:5391 |
| desktop/03-verifie-ta-boite-mail.png | Vérifie ta boîte mail | 55:5433 |
| desktop/04-mot-de-passe-oublie.png | Mot de passe oublié | 55:5454 |
| desktop/05-aujourdhui.png | Aujourd'hui | 8:2 |
| desktop/06-pipeline.png | Pipeline | 8:494 |
| desktop/07-contacts.png | Contacts (version complète, voir SPEC §5.5 pour le périmètre MVP) | 10:740 |
| desktop/08-fiche-contact.png | Fiche contact | 10:1024 |
| desktop/09-fiche-opportunite.png | Fiche opportunité | 11:1135 |
| fenetres/10-nouveau-contact.png | Nouveau contact (erreur + doublon) | 14:125 |
| fenetres/11-nouvelle-opportunite.png | Nouvelle opportunité | 14:2 |
| fenetres/12-relance-faite.png | Relance faite | 14:213 |
| fenetres/13-reporter.png | Reporter (menu) | 14:321 |
| fenetres/14-changer-etape.png | Changer d'étape (menu) | 27:428 |
| mobile/15-aujourdhui.png | Aujourd'hui mobile | 16:2 |
| mobile/16-pipeline.png | Pipeline mobile | 16:225 |
| mobile/17-contacts.png | Contacts mobile | 30:367 |
| mobile/18-fiche-contact.png | Fiche contact mobile | 16:373 |
| mobile/19-nouveau-contact.png | Nouveau contact mobile (ignorer le champ « Statut » : il est calculé) | 41:628 |

Autres pages du fichier Figma utiles plus tard : « États & cas limites » (états vides, thème sombre, planche des états d'interaction, nœud 42:714), « Modales & onboarding », « Parcours » (carte de navigation).

Données d'exemple : les noms, montants et dates des captures sont fictifs. Rappel : le 16 décembre 2026 est un **mercredi** (certaines captures mobiles affichent « Mar. » par erreur).
