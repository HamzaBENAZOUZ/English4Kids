# Word Fighter · English Bootcamp

Application web installable sur Android (PWA) pour un bootcamp d'anglais de 8 jours, 2 h par jour, pour un enfant francophone de 11 ans. Thème « jeu de combat d'arcade » avec des combattants originaux : chaque jour, un boss incarne une erreur typique des francophones (le H muet, le TH prononcé S, ship/sheep…).

- Programme détaillé jour par jour : [docs/PROGRAMME.md](docs/PROGRAMME.md)
- Contenu (histoires, phrases, quiz) : [js/content.js](js/content.js)

## Installer sur Android

1. Ouvrir le lien joueur (avec `?k=...`) dans **Chrome** sur le téléphone.
2. Menu ⋮ → **Ajouter à l'écran d'accueil** / **Installer l'application**.
3. Au premier 🎙️, autoriser le micro.

La vérification de prononciation utilise la reconnaissance vocale de Chrome : il faut Chrome (pas Firefox) et une connexion Internet. Sans reconnaissance vocale, l'app affiche 👍/🔁 pour que le parent juge.

## Comment ça marche

- **TTS** (`speechSynthesis`) : l'app lit les mots, phrases et histoires avec une voix anglaise (britannique par défaut, réglable dans l'espace parent).
- **Reconnaissance** (`webkitSpeechRecognition`, langue `en-GB`/`en-US`, 5 hypothèses) : la phrase entendue est alignée mot à mot avec la phrase attendue (`js/speech.js`). Les mots reconnus passent au vert, les autres au rouge. Score de 0 à 100 %, puis 0 à 3 étoiles.
- **Paires minimales** : l'enfant doit dire « think » ; si le moteur entend « sink », l'app le lui dit.
- **Progression** : stockée sur le téléphone et synchronisée dans Supabase.

## Supabase

Projet partagé : seules des tables et fonctions préfixées `e4k_` sont utilisées ([supabase/migration.sql](supabase/migration.sql)).

- `e4k_learners` (code joueur secret → prénom) et `e4k_attempts` (chaque essai : jour, activité, élément, score, transcription).
- RLS activé **sans aucune policy** : la clé publique ne peut pas lire les tables. L'app passe uniquement par des fonctions RPC qui exigent le code joueur (UUID).
- Le prénom de l'enfant est dans la base, pas dans le code.

Voir les essais d'un joueur :
```sql
select day, activity, item, score, transcript, created_at
from e4k_attempts where learner_key = '<code>' order by created_at desc;
```

## Fiabilité de l'évaluation

La reconnaissance vocale de Chrome/Android répond à « un moteur anglophone a-t-il compris ce mot ? », pas à « chaque son est-il correct ? ».

| Situation | Fiabilité |
|---|---|
| Phrase incompréhensible, mot oublié ou inventé | Bonne : c'est bien détecté |
| Erreur de son dans une phrase (« I sink » pour « I think ») | Faible : le moteur corrige grâce au contexte et accepte souvent |
| Mot isolé d'une paire minimale (think/sink, ship/sheep) | Moyenne : plus exigeant, mais pas phonétique |
| Voix d'enfant, bruit, micro éloigné | Faux négatifs possibles : refaire 1 ou 2 fois, puis l'adulte tranche |

Pour une vraie note par phonème (précision, fluidité, prosodie), il faut un service dédié comme **Azure Pronunciation Assessment** (payant au-delà d'un quota gratuit, clé à garder côté serveur, par exemple dans une Edge Function Supabase). C'est une évolution possible. Même ces services sont moins précis sur les voix d'enfants.

## Développement

Aucun build : HTML/CSS/JS en modules. En local : `python3 -m http.server` puis http://localhost:8000.
