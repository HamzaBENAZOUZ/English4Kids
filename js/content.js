// Contenu du bootcamp : 8 jours, niveau A1-A2, pour un enfant francophone de 11 ans.
// Fil rouge : Sam, 11 ans, vit à Bristol avec son chien Biscuit.
// {F1}..{F9} = prénoms des amis, lus dans la base (e4k_learners.friends) et insérés au démarrage.
export const DAYS = [
  {
    day: 1, special: "H-BLAST!", boss: { name: "Ryder the Silent Ghost", emoji: "👻", intro: "He steals every H! Say your H loud to beat him.", introFr: "Le Fantôme Muet vole tous les H !" },
    emoji: "👋", title: "Me and my family", titleFr: "Moi et ma famille",
    sound: {
      name: "The H sound", ipa: "/h/",
      tip: "En français, on ne prononce pas le « h ». En anglais, si ! Souffle comme sur une vitre pour faire de la buée : « hhh-ello ».",
      words: ["hello", "happy", "house", "horse", "hungry", "holiday", "hand", "hair"],
      pairs: [["hair", "air"], ["hat", "at"], ["heat", "eat"], ["hand", "and"], ["hill", "ill"], ["hold", "old"]],
      twister: "Harry's happy horse hops high on the hill."
    },
    sentences: [
      "Hello, my name is Sam.",
      "I am eleven years old.",
      "I have got a brother and a sister.",
      "My mum is a teacher.",
      "My dad likes cooking.",
      "We live in a big house.",
      "I have got a dog called Biscuit.",
      "How old are you?"
    ],
    listening: {
      title: "Meet Sam",
      text: "Hi! My name is Sam and I am eleven. I live in Bristol, in England, with my family. My mum is called Helen. She is a teacher. My dad is called Harry. He works in a hospital and he loves cooking. I have got a little sister, Hannah. She is six. We have got a dog. His name is Biscuit and he is very funny. On Sundays, we have a big lunch at my grandma's house.",
      questions: [
        { q: "How old is Sam?", options: ["Ten", "Eleven", "Twelve"], answer: 1 },
        { q: "Where does Sam live?", options: ["In London", "In Bristol", "In Paris"], answer: 1 },
        { q: "What is Sam's mum's job?", options: ["A doctor", "A cook", "A teacher"], answer: 2 },
        { q: "Who is Biscuit?", options: ["The dog", "The sister", "The grandma"], answer: 0 },
        { q: "When do they go to grandma's house?", options: ["On Saturdays", "On Sundays", "On Mondays"], answer: 1 }
      ]
    },
    reading: {
      title: "A message from {F3}",
      text: "Hello! I'm {F3} and I'm your new pen friend. I'm twelve and I live in Edinburgh, in Scotland. I've got red hair and green eyes. I haven't got any brothers or sisters, but I've got two cats, Pepper and Salt. My favourite colour is purple and my favourite food is pizza. I like reading and swimming. I don't like football. What about you? Write soon! {F3}",
      vocab: [["pen friend", "correspondant(e)"], ["eyes", "yeux"], ["favourite", "préféré(e)"], ["write soon", "écris-moi vite"]],
      questions: [
        { q: "Where does {F3} live?", options: ["In Scotland", "In Ireland", "In Wales"], answer: 0 },
        { q: "What colour is {F3}'s hair?", options: ["Brown", "Red", "Blond"], answer: 1 },
        { q: "How many cats has {F3} got?", options: ["One", "Two", "Three"], answer: 1 },
        { q: "What does {F3} NOT like?", options: ["Swimming", "Pizza", "Football"], answer: 2 }
      ]
    },
    challenge: {
      en: "Introduce yourself in English: your name, your age, your town, your family and your pet (or the pet you want).",
      fr: "Présente-toi en anglais : ton prénom, ton âge, ta ville, ta famille, ton animal (ou celui que tu voudrais).",
      model: ["My name is ...", "I am ... years old.", "I live in ...", "I have got ...", "My favourite food is ..."]
    }
  },
  {
    day: 2, special: "TH-UNDER STRIKE!", boss: { name: "Kenneth the Snake", emoji: "🐍", intro: "He turns every TH into S. Show him your tongue!", introFr: "Le Serpent transforme les TH en S." },
    emoji: "🏫", title: "School and friends", titleFr: "L'école et les copains",
    sound: {
      name: "The TH sound", ipa: "/θ/ et /ð/",
      tip: "Mets le bout de la langue entre les dents et souffle doucement. Ce n'est ni « s », ni « z », ni « f ». Pour « the », « this », fais vibrer : c'est le même geste avec la voix.",
      words: ["think", "three", "thank you", "Thursday", "mouth", "the", "this", "brother"],
      pairs: [["think", "sink"], ["thing", "sing"], ["three", "free"], ["mouth", "mouse"], ["thank", "tank"], ["they", "day"]],
      twister: "Three thin thinkers think thirty thoughts on Thursday."
    },
    sentences: [
      "This is my school.",
      "My best friend is called {F1}.",
      "I think maths is fun.",
      "We have got English on Thursday.",
      "Thank you, Mrs Smith.",
      "There are thirty children in my class.",
      "My brother and I walk to school together.",
      "What is your favourite subject?"
    ],
    listening: {
      title: "Sam's school day",
      text: "Sam goes to Hillside School. He gets up at seven o'clock and walks to school with his best friend, {F1}. Lessons start at nine. Sam's favourite subject is science, because they do experiments. He thinks maths is difficult, but his teacher, Mr Thomas, is very kind. At lunchtime, Sam and {F1} play football in the playground. On Thursdays, they have art, and Sam paints pictures of Biscuit. School finishes at half past three.",
      questions: [
        { q: "What is the name of Sam's school?", options: ["Hillside School", "Bristol School", "Thomas School"], answer: 0 },
        { q: "How does Sam go to school?", options: ["By bus", "On foot", "By car"], answer: 1 },
        { q: "What is Sam's favourite subject?", options: ["Maths", "Art", "Science"], answer: 2 },
        { q: "What do they do at lunchtime?", options: ["Play football", "Read books", "Paint pictures"], answer: 0 },
        { q: "When does school finish?", options: ["At 3:00", "At 3:30", "At 4:30"], answer: 1 }
      ]
    },
    reading: {
      title: "The new student",
      text: "On Monday, a new boy arrived in Sam's class. His name was {F2} and he came from Canada. He was shy and he didn't talk to anyone. At break time, he sat alone on a bench. Sam and {F1} went to see him. 'Do you want to play with us?' asked Sam. {F2} smiled. He was very good at football! Now the three friends play together every day. {F2} is teaching them some words in French.",
      vocab: [["shy", "timide"], ["alone", "seul(e)"], ["bench", "banc"], ["smiled", "a souri"]],
      questions: [
        { q: "Where did {F2} come from?", options: ["Canada", "Ireland", "Italy"], answer: 0 },
        { q: "How did {F2} feel at first?", options: ["Angry", "Shy", "Tired"], answer: 1 },
        { q: "What was {F2} good at?", options: ["Singing", "Maths", "Football"], answer: 2 },
        { q: "What is {F2} teaching his friends?", options: ["French words", "Dance", "Cooking"], answer: 0 }
      ]
    },
    challenge: {
      en: "Describe your school and your best friend. Use at least 3 words with TH.",
      fr: "Décris ton école et ton meilleur ami ou ta meilleure amie. Utilise au moins 3 mots avec « th ».",
      model: ["My school is called ...", "My best friend is ...", "I think ... is fun.", "On Thursday, we have ..."]
    }
  },
  {
    day: 3, special: "EEE-LECTRIC KICK!", boss: { name: "Chester the Sheep", emoji: "🐑", intro: "He mixes up ship and sheep.", introFr: "Il confond ship et sheep." },
    emoji: "🍕", title: "Food and drinks", titleFr: "La nourriture",
    sound: {
      name: "Short I vs long EE", ipa: "/ɪ/ et /iː/",
      tip: "« ship » : i court et relâché, presque entre « i » et « é ». « sheep » : i long et souriant, comme si tu disais « cheese » pour une photo.",
      words: ["fish", "chicken", "milk", "biscuit", "cheese", "green beans", "ice cream", "eat"],
      pairs: [["ship", "sheep"], ["sit", "seat"], ["live", "leave"], ["fill", "feel"], ["hit", "heat"], ["chip", "cheap"]],
      twister: "Six sheep sit on a big green ship eating cheese."
    },
    sentences: [
      "I'm hungry. Can I have a sandwich, please?",
      "I like fish and chips.",
      "I don't like green beans.",
      "Would you like some milk?",
      "Yes, please. No, thank you.",
      "My favourite dessert is chocolate ice cream.",
      "We eat dinner at seven o'clock.",
      "Can I have the bill, please?"
    ],
    listening: {
      title: "At the café",
      text: "On Saturday, Sam and his dad go to a café. The waiter says, 'Hello! What would you like?' Dad says, 'I'd like a cup of tea and a cheese sandwich, please.' Sam is very hungry. He wants a big breakfast, but it is too expensive. So he orders pancakes with strawberries and a glass of orange juice. The pancakes are delicious! Biscuit is waiting outside. Sam gives him a little piece of pancake.",
      questions: [
        { q: "When do they go to the café?", options: ["On Friday", "On Saturday", "On Sunday"], answer: 1 },
        { q: "What does Dad drink?", options: ["Coffee", "Tea", "Orange juice"], answer: 1 },
        { q: "Why doesn't Sam have a big breakfast?", options: ["It's too big", "It's too expensive", "He isn't hungry"], answer: 1 },
        { q: "What does Sam eat?", options: ["Pancakes", "A sandwich", "Sausages"], answer: 0 },
        { q: "What does Biscuit get?", options: ["A sausage", "Nothing", "A piece of pancake"], answer: 2 }
      ]
    },
    reading: {
      title: "Grandma's recipe: Easy fruit smoothie",
      text: "You need: one banana, five strawberries, a cup of milk and a spoon of honey. First, wash the strawberries. Then, peel the banana and cut it into small pieces. Put the fruit, the milk and the honey in a blender. Mix for thirty seconds. Pour the smoothie into two glasses. Drink it immediately! Be careful: always ask an adult before you use the blender.",
      vocab: [["you need", "il te faut"], ["wash", "laver"], ["peel", "éplucher"], ["pour", "verser"], ["careful", "prudent"]],
      questions: [
        { q: "How many strawberries do you need?", options: ["Three", "Five", "Seven"], answer: 1 },
        { q: "What do you do first?", options: ["Wash the strawberries", "Peel the banana", "Mix"], answer: 0 },
        { q: "How long do you mix?", options: ["Thirty seconds", "Three minutes", "Thirteen seconds"], answer: 0 },
        { q: "Who must you ask before using the blender?", options: ["A friend", "An adult", "Your dog"], answer: 1 }
      ]
    },
    challenge: {
      en: "Café role play! A parent is the waiter. You order a full meal in English.",
      fr: "Joue la scène du café : un parent est le serveur, toi tu commandes un repas complet en anglais.",
      model: ["Hello! What would you like?", "I'd like ..., please.", "Anything to drink?", "Can I have ..., please?", "Here you are!"]
    }
  },
  {
    day: 4, special: "ROARING R!", boss: { name: "Gunnar Rex", emoji: "🦖", intro: "His R comes from the throat. Yours will be English!", introFr: "Son R vient de la gorge." },
    emoji: "🦊", title: "Animals and nature", titleFr: "Les animaux et la nature",
    sound: {
      name: "The English R", ipa: "/r/",
      tip: "Le « r » anglais ne se fait pas dans la gorge ! Recule un peu la langue sans toucher le palais, arrondis les lèvres comme pour « ou ». Et à la fin des mots (car, door) en anglais britannique, on ne le prononce presque pas.",
      words: ["red", "rabbit", "river", "run", "rain", "tree", "frog", "brown"],
      pairs: [["right", "light"], ["road", "load"], ["rock", "lock"], ["grass", "glass"], ["fry", "fly"], ["pray", "play"]],
      twister: "Red rabbits run round the rocky river."
    },
    sentences: [
      "Rabbits can run very fast.",
      "The frog is green and the fox is red.",
      "Birds can fly but they can't swim.",
      "There is a river near my house.",
      "It's raining in the forest.",
      "Elephants are bigger than horses.",
      "My favourite animal is the tiger.",
      "Don't run, the dog is friendly!"
    ],
    listening: {
      title: "A walk in the forest",
      text: "On Sunday morning, Sam, Hannah and their grandpa go for a walk in the forest with Biscuit and Sam's friend {F4}. Grandpa knows a lot about animals. 'Look!' he says. 'A squirrel in that tree!' The squirrel is red and it has got a big tail. Then they walk to the river. They see two ducks and a lot of little frogs. Suddenly, Biscuit runs after a rabbit, but the rabbit is too fast. Biscuit comes back, wet and dirty. Everyone laughs.",
      questions: [
        { q: "Who goes for a walk with Sam and Hannah?", options: ["Their grandpa", "Their mum", "Their teacher"], answer: 0 },
        { q: "What colour is the squirrel?", options: ["Grey", "Brown", "Red"], answer: 2 },
        { q: "What do they see at the river?", options: ["Fish and a fox", "Ducks and frogs", "Horses"], answer: 1 },
        { q: "What does Biscuit run after?", options: ["A rabbit", "A duck", "A squirrel"], answer: 0 },
        { q: "How is Biscuit when he comes back?", options: ["Happy and clean", "Wet and dirty", "Tired and hungry"], answer: 1 }
      ]
    },
    reading: {
      title: "Amazing animal facts",
      text: "Did you know? A cheetah can run at 110 kilometres an hour. It is the fastest land animal in the world. Octopuses have got three hearts and blue blood. Elephants can't jump, but they are very good swimmers. A blue whale's heart is as big as a small car. And cows have best friends! They are happier when they are with them.",
      vocab: [["fastest", "le plus rapide"], ["heart", "cœur"], ["blood", "sang"], ["whale", "baleine"], ["can't", "ne peut pas"]],
      questions: [
        { q: "Which animal is the fastest on land?", options: ["The horse", "The cheetah", "The rabbit"], answer: 1 },
        { q: "How many hearts has an octopus got?", options: ["One", "Two", "Three"], answer: 2 },
        { q: "What can't elephants do?", options: ["Swim", "Jump", "Walk"], answer: 1 },
        { q: "Which animals have best friends?", options: ["Cows", "Whales", "Octopuses"], answer: 0 }
      ]
    },
    challenge: {
      en: "Animal riddle! Describe an animal without saying its name. The parent guesses. Then swap.",
      fr: "Devinette ! Décris un animal sans dire son nom (couleur, taille, ce qu'il sait faire). Le parent devine. Puis on inverse.",
      model: ["It is big / small.", "It is ... (colour).", "It can ...", "It can't ...", "It lives in ...", "What is it?"]
    }
  },
  {
    day: 5, special: "CUP CRUSHER!", boss: { name: "Captain Blake", emoji: "🧢", intro: "Cup or cap? He never knows.", introFr: "Cup ou cap ? Il ne sait jamais." },
    emoji: "⚽", title: "Sports and hobbies", titleFr: "Sports et loisirs",
    sound: {
      name: "Cup or cap?", ipa: "/ʌ/ et /æ/",
      tip: "« cup, fun, run » : un « a » court et détendu, bouche peu ouverte (comme « euh » rapide). « cap, fan, ran » : ouvre grand la bouche, entre « a » et « è ».",
      words: ["fun", "run", "jump", "summer", "cat", "badminton", "dance", "black"],
      pairs: [["cup", "cap"], ["fun", "fan"], ["bug", "bag"], ["hut", "hat"], ["cut", "cat"], ["run", "ran"]],
      twister: "A funny cat ran under my cap to catch a jumping bug."
    },
    sentences: [
      "I love playing football.",
      "Can you swim?",
      "I go swimming on Wednesdays.",
      "My sister plays the guitar.",
      "Running is fun but it makes me tired.",
      "I'm good at drawing.",
      "What do you do at the weekend?",
      "Let's play a game!"
    ],
    listening: {
      title: "The big match",
      text: "It's Saturday afternoon. Sam's football team, the Bristol Bugs, is playing against the Bath Bears. Sam is the goalkeeper. It is cold and it is raining, but there are a lot of people. Mum and Hannah are there with an umbrella. At half time, the score is one-nil for the Bears. Then, the captain, {F7}, passes the ball to {F1}, and {F1} scores a goal! And {F2} scores another one! The final score is two-one. The Bugs are the winners! After the match, they all eat hot dogs.",
      questions: [
        { q: "What is the name of Sam's team?", options: ["The Bath Bears", "The Bristol Bugs", "The Bristol Bears"], answer: 1 },
        { q: "What does Sam do in the team?", options: ["He's the goalkeeper", "He's the captain", "He's the coach"], answer: 0 },
        { q: "What's the weather like?", options: ["Hot and sunny", "Cold and rainy", "Snowy"], answer: 1 },
        { q: "Who scores the second goal for the Bugs?", options: ["{F1}", "Sam", "{F2}"], answer: 2 },
        { q: "What is the final score?", options: ["1-0", "2-1", "2-2"], answer: 1 }
      ]
    },
    reading: {
      title: "Club poster",
      text: "JOIN THE SUMMER ADVENTURE CLUB! For children from 9 to 13 years old. Activities: climbing, canoeing, camping and cooking on a fire. When: every Saturday in July, from 10 am to 4 pm. Price: £5 per day. Bring: a packed lunch, a water bottle, a hat and sun cream. No mobile phones, please! Call Jack on 0117 496 0000 or ask at the sports centre.",
      vocab: [["join", "rejoindre"], ["climbing", "escalade"], ["packed lunch", "pique-nique"], ["bring", "apporte"], ["sun cream", "crème solaire"]],
      questions: [
        { q: "How old must the children be?", options: ["From 5 to 9", "From 9 to 13", "From 13 to 16"], answer: 1 },
        { q: "When is the club?", options: ["Every Saturday in July", "Every Sunday in June", "Every day in August"], answer: 0 },
        { q: "How much is it for one day?", options: ["£4", "£5", "£15"], answer: 1 },
        { q: "What must you NOT bring?", options: ["A hat", "A mobile phone", "A water bottle"], answer: 1 }
      ]
    },
    challenge: {
      en: "Interview! A parent asks you 5 questions about your hobbies. Answer with full sentences. Then you interview the parent.",
      fr: "Interview ! Le parent te pose 5 questions sur tes loisirs, tu réponds en phrases complètes. Ensuite, c'est toi qui interviewes le parent.",
      model: ["What do you like doing?", "I like ...ing.", "Can you ...?", "Yes, I can. / No, I can't.", "I'm good at ..."]
    }
  },
  {
    day: 6, special: "PAST-TENSE PUNCH!", boss: { name: "Zander the Robot", emoji: "🤖", intro: "He says walk-ED! Beat him with real past tense.", introFr: "Il dit « walk-èd » !" },
    emoji: "🏙️", title: "Yesterday in town", titleFr: "Hier en ville (le passé)",
    sound: {
      name: "The -ED endings", ipa: "/t/, /d/, /ɪd/",
      tip: "Le « -ed » ne se dit presque jamais « èd » ! walked = « walkt », played = « playd ». On dit « id » seulement après t ou d : wanted, needed. Écoute bien : présent ou passé ?",
      words: ["walked", "played", "wanted", "jumped", "visited", "watched", "stopped", "needed"],
      pairs: [["walk", "walked"], ["play", "played"], ["want", "wanted"], ["jump", "jumped"], ["watch", "watched"], ["need", "needed"]],
      twister: "Ted wanted to walk, so he walked and talked and stopped and shopped."
    },
    sentences: [
      "Yesterday, I walked to the park.",
      "We played video games after school.",
      "She wanted a new bike.",
      "Excuse me, where is the station?",
      "Go straight on and turn left.",
      "The museum is next to the library.",
      "We visited London last summer.",
      "I watched a film on Friday night."
    ],
    listening: {
      title: "Lost in the city",
      text: "Last Saturday, Sam visited London with his class and his friends {F5} and {F6}. They walked along the river and they looked at Big Ben. Then they visited a museum with dinosaurs. Sam stopped to look at a huge T-rex, and when he turned around, his class wasn't there! He was lost. He asked a police officer for help. 'Go straight on and turn right at the shop,' she said. Sam followed her directions and he found his class in the café. His teacher was very worried!",
      questions: [
        { q: "Where did Sam go last Saturday?", options: ["To London", "To Bath", "To Paris"], answer: 0 },
        { q: "What was in the museum?", options: ["Paintings", "Dinosaurs", "Cars"], answer: 1 },
        { q: "Why did Sam get lost?", options: ["He stopped to look at a T-rex", "He went to the toilet", "He went to a shop"], answer: 0 },
        { q: "Who helped Sam?", options: ["A teacher", "A police officer", "A waiter"], answer: 1 },
        { q: "Where was his class?", options: ["In the park", "In the café", "On the bus"], answer: 1 }
      ]
    },
    reading: {
      title: "Sam's diary",
      text: "Dear Diary, Today was a strange day. In the morning, I wanted to play outside, but it rained all day. So I watched cartoons and I played chess with Dad. I lost three times! In the afternoon, the rain stopped. Hannah and I walked Biscuit to the park. He jumped in a big puddle and splashed Hannah. She screamed, then she laughed. In the evening, we cooked pizza together. It was a good day after all.",
      vocab: [["strange", "étrange"], ["lost", "ai perdu"], ["puddle", "flaque"], ["splashed", "a éclaboussé"], ["after all", "finalement"]],
      questions: [
        { q: "What was the weather like in the morning?", options: ["Sunny", "Rainy", "Windy"], answer: 1 },
        { q: "How many times did Sam lose at chess?", options: ["Once", "Twice", "Three times"], answer: 2 },
        { q: "What did Biscuit do?", options: ["He jumped in a puddle", "He ate a pizza", "He ran away"], answer: 0 },
        { q: "What did they cook in the evening?", options: ["Pancakes", "Pizza", "Soup"], answer: 1 }
      ]
    },
    challenge: {
      en: "Tell the story of last weekend (real or invented) with at least 5 past verbs ending in -ed.",
      fr: "Raconte ton week-end dernier (ou une journée inventée) avec au moins 5 verbes au passé en -ed. Attention à la prononciation de -ed !",
      model: ["Last weekend, I ...ed ...", "Then, I ...", "After that, we ...", "In the evening, ...", "It was great / boring / fun."]
    }
  },
  {
    day: 7, special: "BIRD-WORD WHIRL!", boss: { name: "Dhruv the Blur", emoji: "🌪️", intro: "He blurs every bird and word.", introFr: "Il brouille bird et word." },
    emoji: "✈️", title: "Holidays and weather", titleFr: "Vacances et météo",
    sound: {
      name: "The BIRD sound", ipa: "/ɜː/",
      tip: "« bird, girl, work, first » : ni « eu » français, ni « or ». Lèvres détendues (pas arrondies), langue au milieu, un son long : « bɜɜɜd ». Compare avec « walk » qui est rond.",
      words: ["bird", "girl", "first", "Thursday", "world", "purple", "shirt", "learn"],
      pairs: [["work", "walk"], ["burn", "born"], ["shirt", "short"], ["word", "ward"], ["fur", "four"], ["firm", "form"]],
      twister: "The first girl in the purple shirt learns thirty words on Thursday."
    },
    sentences: [
      "It's sunny and hot today.",
      "What's the weather like in London?",
      "We are going to the beach this summer.",
      "I'd like to travel around the world.",
      "Don't forget your passport!",
      "It was the first time I saw the sea.",
      "Where did you go on holiday?",
      "I'm going to take a lot of photos."
    ],
    listening: {
      title: "A postcard from Cornwall",
      text: "Hi Grandma! We are on holiday in Cornwall. We are staying in a small house near the beach. The weather is great: it's sunny and warm, but it was windy yesterday. Every morning, Hannah and I build sandcastles and Dad goes surfing. He falls in the water all the time! Yesterday, we saw dolphins from a boat. It was the best moment of the holiday. We're going to come home on Thursday. Lots of love, Sam.",
      questions: [
        { q: "Who is the postcard for?", options: ["Grandma", "Tom", "Mum"], answer: 0 },
        { q: "What was the weather like yesterday?", options: ["Rainy", "Windy", "Snowy"], answer: 1 },
        { q: "What does Dad do every morning?", options: ["He swims", "He goes surfing", "He builds sandcastles"], answer: 1 },
        { q: "What did they see from the boat?", options: ["Dolphins", "Whales", "Birds"], answer: 0 },
        { q: "When are they going to come home?", options: ["On Tuesday", "On Thursday", "On Saturday"], answer: 1 }
      ]
    },
    reading: {
      title: "Weather around the world",
      text: "Today in Europe: In London, it's cloudy and cool, 12 degrees. Take an umbrella this afternoon because it's going to rain. In Madrid, it's sunny and hot, 28 degrees. In Oslo, it's snowing and very cold: minus 3 degrees! Wear a warm coat and gloves. In Rome, it's windy but warm, 22 degrees. Tomorrow will be sunny everywhere except in Oslo.",
      vocab: [["cloudy", "nuageux"], ["cool", "frais"], ["degrees", "degrés"], ["gloves", "gants"], ["everywhere", "partout"]],
      questions: [
        { q: "What's the weather like in London?", options: ["Sunny and hot", "Cloudy and cool", "Snowy"], answer: 1 },
        { q: "Where is it 28 degrees?", options: ["Rome", "Madrid", "Oslo"], answer: 1 },
        { q: "What do you need in Oslo?", options: ["Sun cream", "A coat and gloves", "A swimsuit"], answer: 1 },
        { q: "Where will it NOT be sunny tomorrow?", options: ["Oslo", "Madrid", "London"], answer: 0 }
      ]
    },
    challenge: {
      en: "You are a TV weather presenter! Give the weather for 3 cities, like a real presenter.",
      fr: "Tu es présentateur météo à la télé ! Présente la météo de 3 villes (inventée ou réelle) avec le ton d'un vrai présentateur.",
      model: ["Good evening! Here is the weather.", "In ..., it's ... and ... degrees.", "Tomorrow, it's going to ...", "Don't forget your ...!"]
    }
  },
  {
    day: 8, special: "ULTIMATE ENGLISH COMBO!", boss: { name: "Camden the Accent Master", emoji: "👹", intro: "The final boss. Use everything you learned!", introFr: "Le boss final." },
    emoji: "🏆", title: "Final challenge", titleFr: "Le grand défi final",
    sound: {
      name: "All the sounds", ipa: "/h/ /θ/ /iː/ /r/ /ʌ/ -ed /ɜː/",
      tip: "Aujourd'hui, on révise tout ! Prends ton temps, exagère les sons : souffle le h, langue entre les dents pour th, sourire pour ee, bouche ronde pour r.",
      words: ["happy", "three", "sheep", "rabbit", "fun", "walked", "bird", "Thursday"],
      pairs: [["hair", "air"], ["think", "sink"], ["ship", "sheep"], ["right", "light"], ["cup", "cap"], ["work", "walk"]],
      twister: "Harry thinks three red sheep ran to work on Thursday."
    },
    sentences: [
      "Hello! I'm happy to be here.",
      "I think English is fun.",
      "Three green sheep are sleeping on the hill.",
      "The red rabbit ran across the road.",
      "Yesterday, I walked and played in the park.",
      "The first bird is singing in the tree.",
      "Thank you very much for listening.",
      "I did it! I finished the English bootcamp!"
    ],
    listening: {
      title: "Sam's big surprise",
      text: "It's Sam's twelfth birthday today, but nobody says 'Happy birthday' in the morning. Sam is a bit sad. After school, Tom asks him to come to the park. When they arrive, everyone is there: Mum, Dad, Hannah, Grandma, Grandpa, {F2}, {F8}, {F9} and all his friends from the football team. 'Surprise!' they shout. There is a big chocolate cake with twelve candles. Hannah gives him a present: a new football. Biscuit is wearing a funny party hat. It's the best birthday ever!",
      questions: [
        { q: "How old is Sam today?", options: ["Eleven", "Twelve", "Thirteen"], answer: 1 },
        { q: "How does Sam feel in the morning?", options: ["Excited", "A bit sad", "Angry"], answer: 1 },
        { q: "Where is the party?", options: ["At school", "At home", "In the park"], answer: 2 },
        { q: "What is Hannah's present?", options: ["A football", "A cake", "A hat"], answer: 0 },
        { q: "What is Biscuit wearing?", options: ["A scarf", "A party hat", "A T-shirt"], answer: 1 }
      ]
    },
    reading: {
      title: "The time capsule",
      text: "In 2015, the children at Hillside School made a time capsule. They put photos, letters and a newspaper in a metal box, and they buried it under a tree in the playground. Last week, ten years later, the school opened the box. Inside, there was a letter from a girl called Emma. She wrote: 'I hope that in the future, cars can fly and robots do our homework!' Emma is now a scientist. She came to the school to read her letter. Everybody laughed. Cars can't fly yet, but robots can help with homework!",
      vocab: [["time capsule", "capsule temporelle"], ["buried", "ont enterré"], ["later", "plus tard"], ["hope", "espère"], ["yet", "pas encore"]],
      questions: [
        { q: "When did the children make the time capsule?", options: ["In 2005", "In 2015", "Last week"], answer: 1 },
        { q: "Where did they put the box?", options: ["In the library", "Under a tree", "In the classroom"], answer: 1 },
        { q: "What did Emma hope for?", options: ["Flying cars and homework robots", "A new school", "More holidays"], answer: 0 },
        { q: "What is Emma's job now?", options: ["Teacher", "Scientist", "Journalist"], answer: 1 }
      ]
    },
    challenge: {
      en: "The final show! Speak for one minute: introduce yourself, say what you did this week, and say your favourite tongue twister as fast as you can. Record yourself and compare with Day 1!",
      fr: "Le spectacle final ! Prépare et présente un mini-exposé d'une minute : présente-toi, raconte ce que tu as fait cette semaine, et dis ton virelangue préféré le plus vite possible. Enregistre-toi et compare avec ton enregistrement du jour 1 !",
      model: ["Hello everyone! My name is ...", "This week, I learned ...", "My favourite day was ... because ...", "Here is my tongue twister: ...", "Thank you for listening!"]
    }
  }
];

// Planning d'une séance d'environ 2 heures (130 min avec la pause). Chaque bloc ouvre une activité de l'app.
export const PLAN = [
  { id: "warmup", min: 5, icon: "🔁", en: "Warm-up", fr: "Échauffement : révision du jour précédent", act: "review" },
  { id: "sound", min: 15, icon: "👂", en: "Sound Battle", fr: "Le son du jour : écouter, distinguer les paires, répéter", act: "sound" },
  { id: "speak", min: 10, icon: "🗣️", en: "Speak Attack", fr: "Phrases à dire : l'app écoute et vérifie", act: "speak" },
  { id: "arcade", min: 15, icon: "📜", en: "Arcade Story", fr: "Histoire du monde d'English Fighter, lue à voix haute dès l'ouverture + questions + lecture à voix haute", act: "story" },
  { id: "gaps", min: 15, icon: "🧩", en: "Fill the Gaps", fr: "Textes à trous : retrouver les mots manquants de l'histoire et des phrases du jour", act: "gaps" },
  { id: "break", min: 10, icon: "🧃", en: "Break time", fr: "Pause (bouger, boire, pas d'écran)", act: null },
  { id: "video", min: 15, icon: "🎬", en: "Story Video", fr: "Vidéo du jour avec sous-titres anglais + questions", act: "story" },
  { id: "listen", min: 10, icon: "🎧", en: "Listening Round", fr: "Compréhension orale : histoire audio + questions", act: "listen" },
  { id: "read", min: 10, icon: "📖", en: "Reading Round", fr: "Compréhension écrite : texte + vocabulaire + questions + orthographe", act: "read" },
  { id: "readaloud", min: 15, icon: "📣", en: "Read Aloud", fr: "Lecture à voix haute : l'enfant lit tout le texte de l'écoute, phrase par phrase (3 essais par phrase, notation indulgente)", act: "aloud" },
  { id: "order", min: 10, icon: "🔀", en: "Word Puzzle", fr: "Remettre les mots dans l'ordre + dictée", act: "order" },
  { id: "challenge", min: 10, icon: "🎤", en: "Boss Challenge", fr: "Défi oral avec un parent + virelangue + enregistrement", act: "challenge" },
  { id: "wrapup", min: 5, icon: "⭐", en: "Results", fr: "Bilan : étoiles du jour et 3 mots retenus", act: "summary" }
];

// Prénoms par défaut si la base n'est pas joignable.
const DEFAULT_FRIENDS = ["Tom", "Max", "Leo", "Noah", "Jack", "Adam", "Oscar", "Ethan", "Ryan"];
const ORIGINAL = JSON.stringify(DAYS);
export let NAMES = [];
// Remplace {F1}..{F9} par les prénoms des amis (à rappeler si la liste change).
export function personalize(friends) {
  const f = DEFAULT_FRIENDS.map((d, i) => (friends && friends[i]) || d);
  NAMES = f;
  const fresh = JSON.parse(ORIGINAL.replace(/\{F(\d)\}/g, (m, n) => f[+n - 1].replace(/"/g, "")));
  DAYS.splice(0, DAYS.length, ...fresh);
}
personalize([]);
