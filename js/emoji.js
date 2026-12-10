// Emojis automatiques pour les questions et les réponses : aident l'enfant à comprendre sans traduire.
const MAP = [
  [/\bdog|biscuit\b/i, "🐶"], [/\bcat(s)?\b/i, "🐱"], [/\bhorse/i, "🐴"], [/\brabbit/i, "🐰"], [/\bduck/i, "🦆"], [/\bfrog/i, "🐸"],
  [/\bfox/i, "🦊"], [/\bfish/i, "🐟"], [/\bsquirrel/i, "🐿️"], [/\bcheetah/i, "🐆"], [/\boctopus/i, "🐙"], [/\belephant/i, "🐘"],
  [/\bwhale/i, "🐋"], [/\bdolphin/i, "🐬"], [/\bcow/i, "🐄"], [/\bbird/i, "🐦"], [/\bt-rex|dinosaur/i, "🦖"], [/\bgoat/i, "🐐"], [/\bhen\b/i, "🐔"],
  [/\bant\b/i, "🐜"], [/\bgrasshopper/i, "🦗"], [/\bgiraffe/i, "🦒"], [/\bbee\b/i, "🐝"],
  [/\bteacher/i, "🧑‍🏫"], [/\bdoctor/i, "🧑‍⚕️"], [/\bcook\b/i, "🧑‍🍳"], [/\bpolice/i, "👮"], [/\bwaiter/i, "🤵"], [/\bscientist/i, "🧑‍🔬"],
  [/\bjournalist/i, "📰"], [/\bfarmer/i, "🧑‍🌾"], [/\bsailor/i, "⚓"], [/\bgoalkeeper/i, "🧤"], [/\bcaptain/i, "©️"], [/\bcoach/i, "📋"],
  [/\bgrandma|grandpa/i, "👵"], [/\bmum\b/i, "👩"], [/\bdad\b/i, "👨"], [/\bsister/i, "👧"], [/\bbrother/i, "👦"], [/\bfriend/i, "🤝"], [/\bking\b/i, "🤴"], [/\bqueen\b/i, "👸"], [/\bgiant/i, "🧌"], [/\bwitch/i, "🧙"], [/\bdragon/i, "🐉"],
  [/\blondon/i, "🇬🇧"], [/\bparis/i, "🇫🇷"], [/\bscotland/i, "🏴󠁧󠁢󠁳󠁣󠁴󠁿"], [/\bireland/i, "🇮🇪"], [/\bwales/i, "🏴󠁧󠁢󠁷󠁬󠁳󠁿"], [/\bcanada/i, "🇨🇦"], [/\bitaly|rome/i, "🇮🇹"], [/\bmadrid/i, "🇪🇸"], [/\boslo/i, "🇳🇴"], [/\bbristol|bath\b/i, "🏙️"],
  [/\bsunny|sun\b/i, "☀️"], [/\brain/i, "🌧️"], [/\bwind/i, "💨"], [/\bsnow/i, "❄️"], [/\bcloud/i, "☁️"], [/\bhot\b/i, "🥵"], [/\bcold\b/i, "🥶"],
  [/\bpizza/i, "🍕"], [/\bpancake/i, "🥞"], [/\bsandwich/i, "🥪"], [/\bsausage/i, "🌭"], [/\bsoup/i, "🍲"], [/\btea\b/i, "🍵"], [/\bcoffee/i, "☕"], [/\bjuice/i, "🧃"],
  [/\bstrawberr/i, "🍓"], [/\bbanana/i, "🍌"], [/\bcake/i, "🎂"], [/\bbread/i, "🍞"], [/\bbeans?\b/i, "🫘"], [/\bnothing/i, "🚫"],
  [/\bfootball/i, "⚽"], [/\bswim/i, "🏊"], [/\bsurf/i, "🏄"], [/\bsandcastle/i, "🏰"], [/\bsing/i, "🎤"], [/\bdanc/i, "💃"], [/\bmusic/i, "🎵"], [/\bread/i, "📖"], [/\bpaint|art\b/i, "🎨"], [/\bchess/i, "♟️"],
  [/\bmaths/i, "➗"], [/\bscience/i, "🔬"], [/\bfrench/i, "🇫🇷"], [/\bschool|class/i, "🏫"], [/\bbus\b/i, "🚌"], [/\bcar(s)?\b/i, "🚗"], [/\bfoot\b/i, "🚶"], [/\bboat|ship/i, "⛵"], [/\bbike/i, "🚲"],
  [/\bpark\b/i, "🌳"], [/\btree/i, "🌳"], [/\bhome|house/i, "🏠"], [/\bcafé|cafe/i, "☕"], [/\bmuseum/i, "🏛️"], [/\blibrary/i, "📚"], [/\bshop/i, "🛍️"], [/\bisland/i, "🏝️"], [/\bsky\b/i, "☁️"], [/\bsea\b/i, "🌊"], [/\bcave/i, "🕳️"],
  [/\bhat\b/i, "🎩"], [/\bparty/i, "🥳"], [/\bscarf/i, "🧣"], [/\bt-shirt/i, "👕"], [/\bcoat|gloves/i, "🧤"], [/\bphone/i, "📱"], [/\bwater bottle/i, "🍼"], [/\bpuddle/i, "💦"], [/\bpresent|gift/i, "🎁"],
  [/\bwood/i, "🪵"], [/\bpaper/i, "📄"], [/\bstone/i, "🪨"], [/\bgold/i, "🪙"], [/\bmagic/i, "✨"], [/\bmask/i, "🎭"], [/\bsack|bag/i, "👜"], [/\bbox\b/i, "📦"], [/\bbasket/i, "🧺"], [/\brope/i, "🪢"],
  [/\bnose/i, "👃"], [/\bears?\b/i, "👂"], [/\bfeet|foot/i, "🦶"], [/\bhair/i, "💇"], [/\bred\b/i, "🔴"], [/\bbrown/i, "🟤"], [/\bgrey|gray/i, "⚪"], [/\bblond/i, "👱"],
  [/\bhappy|great day|excited/i, "😄"], [/\bsad|bad day/i, "😢"], [/\bangry/i, "😠"], [/\bshy/i, "😳"], [/\btired/i, "😴"], [/\bwet|dirty/i, "💦"], [/\bclean\b/i, "🧼"], [/\bmoral/i, "💡"], [/\bsong/i, "🎵"], [/\bnews/i, "📰"],
  [/\badult/i, "🧑"], [/\btoilet/i, "🚽"], [/\bjump/i, "🦘"], [/\bwalk/i, "🚶"], [/\bcooking/i, "🍳"], [/\bexpensive/i, "💰"], [/\bhungry/i, "😋"],
  [/\bmix\b/i, "🥄"], [/\bseconds|minutes/i, "⏱️"], [/\bran away/i, "🏃"], [/\bholiday/i, "🏖️"], [/\bweek|day\b/i, "📅"], [/\btoo big/i, "⬆️"],
  [/\bmonday|tuesday|wednesday|thursday|friday|saturday|sunday/i, "📅"], [/\b\d+(:\d+)?\b|\bat \d/i, "🕒"], [/£/, "💷"],
  [/\b(one|once)\b/i, "1️⃣"], [/\b(two|twice)\b/i, "2️⃣"], [/\bthree\b/i, "3️⃣"], [/\bfive\b/i, "5️⃣"], [/\bseven\b/i, "7️⃣"], [/\bten\b/i, "🔟"], [/\beleven\b/i, "1️⃣1️⃣"], [/\btwelve\b/i, "1️⃣2️⃣"]
];
export function emojiFor(text) {
  const hit = MAP.find(([re]) => re.test(text));
  return hit ? hit[1] : "";
}
// Emoji du type de question (qui, où, quand…)
export function qEmoji(q) {
  return /^who/i.test(q) ? "🧑" : /^where/i.test(q) ? "📍" : /^when|what time/i.test(q) ? "🕒" : /^how many|how much|how old/i.test(q) ? "🔢" : /^why/i.test(q) ? "🤔" : /^how/i.test(q) ? "❓" : "❔";
}
