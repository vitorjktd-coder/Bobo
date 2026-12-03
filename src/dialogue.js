export const OPENING = {
  line: "So. You actually came. I was starting to think my texts were disappearing into the void.",
  reaction: 'tease',
  mood: 'amused',
};

export const BEATS = [
  {
    prompt: "I was starting to think this was a ghosting situation. What took you so long?",
    choices: [
      {
        text: 'The void has terrible reception. I came to deliver my reply in person.',
        tone: 'playful',
        icon: '✦',
        spark: 2,
        reaction: 'laugh',
        mood: 'delighted',
        reply: "Wow. You had that one loaded and everything. ... Okay. I'm impressed. A little.",
      },
      {
        text: "I've been looking forward to this all week. Genuinely.",
        tone: 'sincere',
        icon: '♡',
        spark: 2,
        reaction: 'soft',
        mood: 'soft',
        reply: "Yeah? ... Me too. I almost canceled twice, but only because I'm a coward.",
      },
      {
        text: 'You looked too good in that photo to skip.',
        tone: 'bold',
        icon: '☾',
        spark: 1,
        reaction: 'shy',
        mood: 'flustered',
        reply: 'Careful. Flattery is my weakness. And I have terrible impulse control.',
      },
    ],
  },
  {
    prompt: "Okay, your turn. What's the worst thing on my bookshelf? Be honest. I can take it.",
    choices: [
      {
        text: 'The shirtless duke. Obviously. Respect to the craft.',
        tone: 'playful',
        icon: '✦',
        spark: 2,
        reaction: 'laugh',
        mood: 'delighted',
        reply: "His name is Lord Ashworth, and he has a horse. ... You're lucky you're cute.",
      },
      {
        text: 'The notebook you tried to hide. I want to know what is in it.',
        tone: 'sincere',
        icon: '♡',
        spark: 2,
        reaction: 'shy',
        mood: 'caught',
        reply: "That's... not fair. Nobody's ever asked about the notebook. ... Maybe later. If you're good.",
      },
      {
        text: 'I was too busy looking at you to read the spines.',
        tone: 'bold',
        icon: '☾',
        spark: 1,
        reaction: 'tease',
        mood: 'smug',
        reply: "Smooth. Very smooth. I'm going to pretend that didn't work on me.",
      },
    ],
  },
  {
    prompt: 'Can I ask you something real? ... What are you actually looking for? Not the résumé answer.',
    choices: [
      {
        text: 'Something that feels like this. Easy. No performance.',
        tone: 'sincere',
        icon: '♡',
        spark: 2,
        reaction: 'soft',
        mood: 'open',
        reply: "That's the first honest answer anyone's given me in months. ... Don't make me like you too much.",
      },
      {
        text: 'Good conversation. Great wine. A reason to stay past midnight.',
        tone: 'playful',
        icon: '✦',
        spark: 1,
        reaction: 'laugh',
        mood: 'amused',
        reply: "A reason. Hm. I can work with that. The wine's already here.",
      },
      {
        text: 'Someone who laughs at my jokes and steals my hoodies.',
        tone: 'bold',
        icon: '☾',
        spark: 2,
        reaction: 'tease',
        mood: 'flirty',
        reply: 'Bold. Specific. ... I do look excellent in a stolen hoodie.',
      },
    ],
  },
];

export const ENDINGS = {
  lean: {
    title: 'She leans in',
    subtitle: 'Ending 01 · electricity',
    quote: 'So are you going to keep sitting all the way over there?',
    note: 'Maya pats the cushion beside her. The rain keeps time. You stay.',
  },
  warm: {
    title: 'One more song',
    subtitle: 'Ending 02 · a good sign',
    quote: "Stay for one more song. Then we'll see.",
    note: 'She refills your glass without asking. Outside, the city goes quiet.',
  },
  slow: {
    title: 'Slow burn',
    subtitle: 'Ending 03 · to be continued',
    quote: 'Text me when you get home. I mean it.',
    note: 'At the door, she holds your gaze a beat longer than she needs to.',
  },
};

export function endingFor(spark) {
  if (spark >= 5) return ENDINGS.lean;
  if (spark >= 3) return ENDINGS.warm;
  return ENDINGS.slow;
}
