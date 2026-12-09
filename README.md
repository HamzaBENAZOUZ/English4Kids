# English Fighter · English Bootcamp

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

## Vidéos et mode avion

Le round Écoute ouvre un **lecteur vidéo intégré** sur son propre écran (`#/day/N/video`) :
- lien YouTube (collé dans l'espace parent, stocké dans `e4k_videos`) : lecture en ligne, sous-titres anglais forcés ;
- **fichier importé** (vidéo + sous-titres `.srt`/`.vtt`, gardés dans le téléphone via IndexedDB) : lecture **hors connexion**, sous-titres activables, vitesse x1/x0.75/x0.5, retour 5 s, liste des répliques cliquable avec la réplique en cours surlignée, et « Say this line » pour répéter une réplique avec vérification de prononciation.

LibreTube est une app Android native : elle ne peut pas être intégrée dans une app web. Elle peut servir à récupérer le fichier et les sous-titres avant import.

## Supabase

Projet partagé : seules des tables et fonctions préfixées `e4k_` sont utilisées ([supabase/migration.sql](supabase/migration.sql)).

- `e4k_learners` (code joueur secret → prénom) et `e4k_attempts` (chaque essai : jour, activité, élément, score, transcription).
- RLS activé **sans aucune policy** : la clé publique ne peut pas lire les tables. L'app passe uniquement par des fonctions RPC qui exigent le code joueur (UUID).
- Le prénom de l'enfant et ceux de ses amis (colonne `friends`, insérés dans les histoires à la place de `{F1}`…`{F9}`) sont dans la base, pas dans le code.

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

### Mode expert open source (analyse son par son)

À activer dans l'espace parent. Un modèle de reconnaissance de **phonèmes** tourne dans le téléphone avec [Transformers.js](https://github.com/huggingface/transformers.js) : [robg/speako-phoneme-recognizer](https://huggingface.co/robg/speako-phoneme-recognizer) (wav2vec2 XLS-R 300M fine-tuné sur TIMIT, Apache-2.0, ~355 Mo quantifié, téléchargé une fois puis mis en cache). Il écrit les sons réellement prononcés en API (ex. `sɪŋk`), et `js/phoneme.js` les aligne avec la prononciation de référence ([CMUdict](https://github.com/cmusphinx/cmudict), BSD, dans `js/phonedict.js`). Contrairement à la reconnaissance de Chrome, il ne « corrige » pas avec le contexte : un TH dit S est vu comme un S.

Limites : modèle entraîné sur des voix d'adultes américains (TIMIT), donc moins précis sur une voix d'enfant et plus strict sur l'accent britannique (des tolérances sont prévues pour le R final, t/d/ɾ, etc.) ; inventaire de 39 sons (pas de distinction /ʌ/–/ə/ ni /ɔ/–/ɑ/) ; analyse de 1 à 5 s sur un téléphone moyen. Adaptation à la voix de l'enfant (espace parent) : **sévérité** (indulgent / normal / exigeant) et **calibrage** sur 8 mots faciles. Le calibrage mesure l'erreur moyenne du modèle sur sa voix et la retire du score, sauf pour les sons ciblés du bootcamp (θ ð h i ɪ ɹ æ ɝ) qui restent comptés en entier. En mode expert, la voix de l'app passe en anglais américain, l'accent de référence du modèle.

C'est un bon indicateur pour les sons ciblés (h, th, i/iː, r, æ, -ed, ɝ), pas un examen.

Alternative payante encore plus complète : Azure Pronunciation Assessment.

## Développement

Aucun build : HTML/CSS/JS en modules. En local : `python3 -m http.server` puis http://localhost:8000.
