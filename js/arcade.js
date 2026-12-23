// Round « Arcade Story » : un petit texte par jour, dans le monde d'English Fighter (combattants et boss originaux de l'app).
// {P} = nom du combattant du joueur, {B} = nom du boss du jour (remplacés à l'affichage), {F1}.. = prénoms des amis.
// gaps = mots à retrouver dans le texte (exercice à trous) : chacun apparaît tel quel (même casse) dans le texte.
export const ARCADE = {
  1: {
    title: "The Ghost Who Steals the H",
    text: "Your name is {P}. You are a young fighter in the Word Fighter Arena. You live in a happy house on a hill with your family. Every morning, your mum makes hot chocolate and your dad says: 'Have a good day, hero!' But today there is a problem. {B} is in town. He is a ghost and he hates the letter H. He takes the H from every word! Now people say 'ello' and 'appy'. Your little sister is sad. 'Help me!' she says. You go to the arena. You take a big breath and you shout: 'HELLO! HAPPY! HOUSE!' The ghost is very surprised. His hands shake. Your H is too strong for him! He runs away, and your family has a big lunch to say thank you.",
    vocab: [["fighter", "combattant"], ["hill", "colline"], ["ghost", "fantôme"], ["breath", "souffle"], ["shout", "crier"], ["shake", "tremblent"]],
    questions: [
      { q: "Where do you live?", options: ["In a flat in town", "In a house on a hill", "In the arena"], answer: 1 },
      { q: "What does the ghost hate?", options: ["The letter H", "Hot chocolate", "The arena"], answer: 0 },
      { q: "Who is sad?", options: ["Your mum", "Your dad", "Your little sister"], answer: 2 },
      { q: "What does your family do at the end?", options: ["They go to bed", "They have a big lunch", "They watch TV"], answer: 1 }
    ],
    gaps: ["house", "morning", "ghost", "sister", "breath", "lunch"]
  },
  2: {
    title: "The Thunder Training School",
    text: "On Thursday, you go to the Thunder Training School. It is a school for young fighters. Your best friend {F1} is there too. Your teacher is Master Thomas. He is very old, but he is very strong. 'Today, we learn the Thunder Strike,' he says. 'Put your tongue between your teeth and blow: TH!' You try three times. 'Thank you, Master!' you say. Suddenly, {B} comes into the classroom. 'Sank you! Sree! Sursday!' he says. He can't say TH. Everybody laughs. You and {F1} think together. 'Let's do the Thunder Strike!' You both shout: 'THIRTY-THREE THUNDERS!' The snake is so surprised that he falls on the floor. Master Thomas smiles. 'You are my best students,' he says.",
    vocab: [["tongue", "langue"], ["teeth", "dents"], ["blow", "souffler"], ["laughs", "rit"], ["floor", "sol"], ["together", "ensemble"]],
    questions: [
      { q: "When do you go to the school?", options: ["On Tuesday", "On Thursday", "On Sunday"], answer: 1 },
      { q: "Who is your teacher?", options: ["Master Thomas", "{F1}", "The snake"], answer: 0 },
      { q: "Where do you put your tongue?", options: ["Between your teeth", "On your nose", "Behind your ear"], answer: 0 },
      { q: "What does the snake do at the end?", options: ["He sings", "He falls on the floor", "He runs home"], answer: 1 }
    ],
    gaps: ["Thursday", "friend", "teacher", "tongue", "three", "floor"]
  },
  3: {
    title: "Trouble at the Fighter Café",
    text: "After a long fight, you are very hungry. You go to the Fighter Café near the beach. The cook is a big man with a green hat. 'What would you like?' he asks. 'I'd like fish and chips and a glass of milk, please,' you say. But then a big ship arrives. {B} is on the ship with six sheep! 'I want to eat all the cheese!' he shouts. The sheep eat the bread, the chips and the ice cream. The cook is very angry. You stand up. 'Sit down on your seat, sheep!' you say. You do the Electric Kick: 'EEEEE!' The sheep run back to the ship. The cook gives you a free chicken sandwich. 'Thank you, champion!' he says.",
    vocab: [["hungry", "affamé"], ["cook", "cuisinier"], ["ship", "bateau"], ["sheep", "mouton(s)"], ["seat", "siège, place"], ["free", "gratuit"]],
    questions: [
      { q: "Where is the café?", options: ["Near the beach", "In the forest", "At school"], answer: 0 },
      { q: "What do you want to drink?", options: ["Orange juice", "Tea", "Milk"], answer: 2 },
      { q: "How many sheep are on the ship?", options: ["Three", "Six", "Ten"], answer: 1 },
      { q: "What does the cook give you?", options: ["A free chicken sandwich", "Fish and chips", "An ice cream"], answer: 0 }
    ],
    gaps: ["hungry", "cook", "milk", "ship", "cheese", "seat"]
  },
  4: {
    title: "The Rainforest Race",
    text: "Today the fight is in the rainforest. It is green and wet, and it is raining. There are frogs, birds and a big brown bear. {B} is waiting near the river. He is a red dinosaur with a very loud voice. He roars: 'GRRR!' But his R comes from his throat, like in French. 'Let's have a race,' says the dinosaur. 'Ready, steady, GO!' You run very fast. You jump over a tree and you cross the river on a rock. The rabbits and the parrots shout: 'Run, run, run!' You arrive first! To win, you must say the magic words: 'Red rabbits run round the rock.' You curl your tongue and you say it perfectly. The dinosaur is very sad. 'You are the real champion,' he says.",
    vocab: [["rainforest", "forêt tropicale"], ["river", "rivière"], ["roars", "rugit"], ["throat", "gorge"], ["race", "course"], ["rock", "rocher"]],
    questions: [
      { q: "What is the weather like?", options: ["It is sunny", "It is raining", "It is snowing"], answer: 1 },
      { q: "Where is the boss waiting?", options: ["Near the river", "In a tree", "In a cave"], answer: 0 },
      { q: "How do you cross the river?", options: ["On a boat", "On a rock", "On a bridge"], answer: 1 },
      { q: "Who arrives first?", options: ["The dinosaur", "The rabbits", "You"], answer: 2 }
    ],
    gaps: ["raining", "river", "roars", "race", "rock", "parrots"]
  },
  5: {
    title: "The Arcade Cup Final",
    text: "It's Sunday and it's the day of the big match: the Arcade Cup! Your team is called the Thunder Cats. Your friend {F2} plays in goal. The other team has a captain with a black cap. It's {B}! He is fast, but he is not very nice. The match begins. You run and you jump. You pass the ball to your friend, and... GOAL! One - nil! But the captain is angry. He kicks you and you fall on the grass. The referee shows him a red card. In the last minute, you have the ball. You shout 'CUP CRUSHER!' and you shoot. GOAL! Two - nil! Your team wins the cup. Everybody is happy. You drink a cup of hot chocolate with your team and you sing a funny song.",
    vocab: [["team", "équipe"], ["captain", "capitaine"], ["grass", "herbe"], ["referee", "arbitre"], ["shoot", "tirer"], ["cup", "coupe, tasse"]],
    questions: [
      { q: "What is your team called?", options: ["The Thunder Cats", "The Black Caps", "The Red Dogs"], answer: 0 },
      { q: "What does the captain wear?", options: ["A red hat", "A black cap", "A blue cup"], answer: 1 },
      { q: "What does the referee show?", options: ["A yellow card", "A red card", "A green card"], answer: 1 },
      { q: "What is the final score?", options: ["One - nil", "Two - nil", "Two - one"], answer: 1 }
    ],
    gaps: ["match", "team", "captain", "ball", "grass", "cup"]
  },
  6: {
    title: "The Night in Arcade City",
    text: "Last night, you visited Arcade City with {F3}. You walked in the streets and you looked at the shops. Suddenly, the lights stopped. Everything was dark! A robot jumped out of a bus. It was {B}. 'I WALK-ED! I PLAY-ED!' he shouted. He wanted to stop all the music in the city. You followed the robot to the museum. He started a big machine. You opened the door and you shouted: 'PAST-TENSE PUNCH! Walked! Played! Wanted!' The robot was confused. His lights changed from red to green. Then he smiled. 'I'm sorry,' he said. 'I just wanted a friend.' You turned off the machine and the lights came back. That night, you danced in the square with the robot and {F3}.",
    vocab: [["streets", "rues"], ["lights", "lumières"], ["dark", "sombre, noir"], ["followed", "as suivi"], ["confused", "perdu, troublé"], ["square", "place (de la ville)"]],
    questions: [
      { q: "Where did you go last night?", options: ["To the beach", "To Arcade City", "To school"], answer: 1 },
      { q: "Where did the robot come from?", options: ["Out of a bus", "Out of a shop", "Out of the river"], answer: 0 },
      { q: "Where did you follow the robot?", options: ["To the library", "To the station", "To the museum"], answer: 2 },
      { q: "What did the robot want?", options: ["A friend", "A bike", "Some money"], answer: 0 }
    ],
    gaps: ["visited", "walked", "stopped", "followed", "opened", "danced"]
  },
  7: {
    title: "The Storm on the Island",
    text: "It's the summer holidays. You fly to a hot island. The weather is sunny and the sea is blue. On the first day, you swim and you take a lot of photos of birds. But on the third day, the sky turns dark. A big storm arrives. It's {B}! He turns and turns like a tornado. He takes the birds, the umbrellas and all the words in the town. Nobody can talk! You climb to the top of a hill. The wind is very strong. You remember your special move. You turn three times and you shout: 'BIRD! WORD! FIRST! THIRD!' The wind stops. The birds come back and the sun comes out. The people say: 'Thank you! You are the first hero of the island!'",
    vocab: [["island", "île"], ["storm", "tempête"], ["sky", "ciel"], ["wind", "vent"], ["climb", "grimper"], ["nobody", "personne"]],
    questions: [
      { q: "What is the weather like on the first day?", options: ["Rainy", "Sunny", "Snowy"], answer: 1 },
      { q: "What do you take photos of?", options: ["Birds", "Boats", "Trees"], answer: 0 },
      { q: "What does the storm take?", options: ["The boats and the cars", "The birds and the words", "The sun and the sea"], answer: 1 },
      { q: "Where do you climb?", options: ["To the top of a hill", "To the top of a tree", "To the top of a hotel"], answer: 0 }
    ],
    gaps: ["island", "sunny", "birds", "storm", "wind", "first"]
  },
  8: {
    title: "The Final Fight",
    text: "This is the last stage. You are in the Grand Arena. Thousands of people are watching. All your old enemies are there: the Ghost, the Snake, the Sheep, the Dinosaur, the Captain, the Robot and the Storm. Now they are your friends, and they shout your name: '{P}! {P}!' The final boss is {B}. He speaks every accent in the world. 'You can't beat me,' he laughs. The fight begins. He attacks with difficult words, but you are ready. You say 'hello' with a strong H. You say 'thank you' with your tongue between your teeth. You say 'sheep' with a big smile, 'red' with an English R and 'bird' like a real English speaker. The boss is tired. You finish with the ULTIMATE ENGLISH COMBO! Knock-out! You are the new champion of the Word Fighter Arena!",
    vocab: [["stage", "niveau, étape"], ["enemies", "ennemis"], ["beat", "battre"], ["ready", "prêt"], ["tired", "fatigué"], ["champion", "champion"]],
    questions: [
      { q: "Where is the final fight?", options: ["In the Grand Arena", "In the forest", "At school"], answer: 0 },
      { q: "What are your old enemies now?", options: ["Your teachers", "Your friends", "Your brothers"], answer: 1 },
      { q: "What does the boss speak?", options: ["Every accent in the world", "Only French", "Nothing"], answer: 0 },
      { q: "What are you at the end?", options: ["A teacher", "A ghost", "The new champion"], answer: 2 }
    ],
    gaps: ["stage", "watching", "friends", "teeth", "smile", "champion"]
  }
};
