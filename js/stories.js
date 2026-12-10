// Vidéo du jour (YouTube, sous-titres anglais) : titre, chaîne, résumé, mots à connaître avant de regarder, questions après.
// L'ordre suit la liste donnée par le parent (jour 1 = Pinocchio … jour 8 = The Fox and the Mysterious Sack).
// Questions « sûres » seulement : sur les histoires moins connues, on ne pose que des questions vérifiables par le titre ou l'image.
export const STORIES = {
  1: { emoji: "🤥", title: "The Adventures of Pinocchio", channel: "Fairy Tales and Stories for Kids", min: 14,
    about: "A wooden puppet comes to life. When he tells a lie, his nose grows!",
    aboutFr: "Une marionnette en bois prend vie. Quand il ment, son nez s'allonge !",
    words: ["puppet = marionnette", "wood / wooden = bois / en bois", "a lie / to lie = un mensonge / mentir", "nose = nez", "to grow = grandir, pousser", "a real boy = un vrai petit garçon"],
    questions: [
      { q: "What is Pinocchio made of?", options: ["Wood", "Paper", "Stone"], answer: 0 },
      { q: "What happens when Pinocchio tells a lie?", options: ["His ears grow", "His nose grows", "His feet grow"], answer: 1 },
      { q: "What does Pinocchio want to become?", options: ["A king", "A real boy", "A bird"], answer: 1 }
    ], tell: "Did you ever tell a lie? What happened?" },
  2: { emoji: "🌱", title: "Jack and the Beanstalk", channel: "The Fable Cottage · UK English accent", min: 14,
    about: "Jack swaps his cow for magic beans. A giant beanstalk grows up to the sky… and a giant lives there!",
    aboutFr: "Jack échange sa vache contre des haricots magiques. Un haricot géant pousse jusqu'au ciel… et un ogre y vit !",
    words: ["a cow = une vache", "beans = des haricots", "beanstalk = tige de haricot", "a giant = un géant", "to climb = grimper", "gold = or"],
    questions: [
      { q: "What does Jack get for his cow?", options: ["Magic beans", "A horse", "Some bread"], answer: 0 },
      { q: "Where does the beanstalk go?", options: ["Under the sea", "Up to the sky", "Into a cave"], answer: 1 },
      { q: "Who lives at the top?", options: ["A dragon", "A giant", "A queen"], answer: 1 }
    ], tell: "Listen to the British accent: say 'beanstalk' and 'giant' like the narrator." },
  3: { emoji: "🦒", title: "Think Big!", channel: "Vooks · Read Aloud", min: 15,
    about: "A read-aloud picture book with animals of the savanna. Listen carefully and look at the pictures.",
    aboutFr: "Un album lu à voix haute, avec les animaux de la savane. Écoute bien et regarde les images.",
    words: ["big / bigger / the biggest = grand / plus grand / le plus grand", "small / tiny = petit / minuscule", "a giraffe, an elephant = une girafe, un éléphant", "to think = penser", "brave = courageux"],
    questions: [
      { q: "What is the name of this story?", options: ["Think Small", "Think Big!", "Run Fast"], answer: 1 },
      { q: "Which animal has a very long neck?", options: ["The giraffe", "The elephant", "The bee"], answer: 0 }
    ], tell: "Who is the hero of the story? What is his problem? Tell a parent in English." },
  4: { emoji: "🧭", title: "Gulliver's Travels", channel: "Fairy Tales and Stories for Kids", min: 10,
    about: "Gulliver is a sailor. After a shipwreck, he wakes up on an island of tiny people, the Lilliputians.",
    aboutFr: "Gulliver est un marin. Après un naufrage, il se réveille sur une île peuplée de tout petits hommes, les Lilliputiens.",
    words: ["a sailor = un marin", "a ship / a shipwreck = un bateau / un naufrage", "tiny = minuscule", "rope = corde", "to tie = attacher", "an island = une île"],
    questions: [
      { q: "What is Gulliver's job?", options: ["A sailor", "A farmer", "A teacher"], answer: 0 },
      { q: "How big are the people on the island?", options: ["Very tall", "Tiny", "Normal"], answer: 1 },
      { q: "What do they do when Gulliver is asleep?", options: ["They tie him up", "They sing", "They run away"], answer: 0 }
    ], tell: "Imagine you are a giant in Lilliput. What do you do?" },
  5: { emoji: "😣", title: "Benji, the Bad Day, and Me", channel: "Vooks · Social Emotional Learning", min: 11,
    about: "A boy has a very bad day. His little brother Benji also has bad days. A story about feelings and kindness.",
    aboutFr: "Un garçon passe une très mauvaise journée. Son petit frère Benji aussi a des jours difficiles. Une histoire sur les émotions et la gentillesse.",
    words: ["a bad day = une mauvaise journée", "angry / sad / upset = en colère / triste / contrarié", "a brother = un frère", "to feel better = se sentir mieux", "kind = gentil", "a blanket = une couverture"],
    questions: [
      { q: "What kind of day does the boy have?", options: ["A great day", "A bad day", "A birthday"], answer: 1 },
      { q: "Who is Benji?", options: ["His brother", "His teacher", "His dog"], answer: 0 }
    ], tell: "What do YOU do to feel better after a bad day? Say it in English." },
  6: { emoji: "🐜", title: "The Ant and the Grasshopper", channel: "Zgapariko English", min: 11,
    about: "All summer the ant works hard. The grasshopper plays music and has fun. Then winter comes…",
    aboutFr: "Tout l'été, la fourmi travaille dur. La cigale (ici une sauterelle) joue de la musique et s'amuse. Puis l'hiver arrive…",
    words: ["an ant = une fourmi", "a grasshopper = une sauterelle", "to work hard = travailler dur", "summer / winter = été / hiver", "food = nourriture", "cold = froid"],
    questions: [
      { q: "What does the ant do in summer?", options: ["She works hard", "She sleeps", "She plays music"], answer: 0 },
      { q: "What does the grasshopper do in summer?", options: ["He collects food", "He plays music", "He builds a house"], answer: 1 },
      { q: "What is the problem in winter?", options: ["It's too hot", "The grasshopper has no food", "The ant is lost"], answer: 1 }
    ], tell: "Are you more like the ant or the grasshopper? Why?" },
  7: { emoji: "🐰", title: "Lilly the Clever Rabbit and the Magic Mask", channel: "Mr Book and Me Stories", min: 9,
    about: "Lilly is a small but clever rabbit. She meets a witch and a magic mask. Can she use her brain to win?",
    aboutFr: "Lilly est une petite lapine très maligne. Elle rencontre une sorcière et un masque magique. Va-t-elle gagner grâce à son intelligence ?",
    words: ["clever = malin, intelligent", "a rabbit = un lapin", "a mask = un masque", "magic = magique", "a witch = une sorcière", "a trick = une ruse"],
    questions: [
      { q: "What animal is Lilly?", options: ["A cat", "A rabbit", "A mouse"], answer: 1 },
      { q: "What is special about the mask?", options: ["It is magic", "It is gold", "It is broken"], answer: 0 }
    ], tell: "How is Lilly clever? Explain in 2 sentences." },
  8: { emoji: "🦊", title: "The Fox and the Mysterious Sack", channel: "Mr Book and Me Stories", min: 9,
    about: "A sly fox carries a mysterious sack from house to house. What is inside? A moral story about tricks.",
    aboutFr: "Un renard rusé transporte un sac mystérieux de maison en maison. Qu'y a-t-il dedans ? Une histoire avec une morale sur la ruse.",
    words: ["a fox = un renard", "a sack = un sac", "mysterious = mystérieux", "a goat, a hen = une chèvre, une poule", "sly = rusé", "inside = dedans"],
    questions: [
      { q: "What does the fox carry?", options: ["A box", "A sack", "A basket"], answer: 1 },
      { q: "What kind of story is it?", options: ["A moral story", "A news report", "A song"], answer: 0 }
    ], tell: "What is the moral of the story? Say it in one English sentence." }
};
