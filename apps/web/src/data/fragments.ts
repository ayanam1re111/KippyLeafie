export type FragmentType = 'Highlight' | 'Margin note' | 'Reflection';

export type FragmentRecord = {
  id: string;
  type: FragmentType;
  /** How the fragment was captured: a page excerpt (+ optional note) vs. a standalone thought. */
  origin?: 'excerpt' | 'thought';
  body: string;
  annotation: string;
  book: string;
  author: string;
  date: string;
  /** ISO timestamp of when the thought was written (absent for static preview data). */
  createdAt?: string;
  /** Real book id when the fragment is linked to a book (absent for independent thoughts / previews). */
  bookId?: string;
  locator: string;
  tags: string[];
  relatedIds: string[];
  variant: 'hero' | 'fold' | 'strip' | 'index' | 'wide';
};

export const previewFragments: FragmentRecord[] = [
  {
    id: 'fragment-01', type: 'Margin note',
    body: 'To live as an artist is a way of being in the world. A way of perceiving. A practice of paying attention.',
    annotation: 'A note about resisting the urge to close every question too early.',
    book: 'The Creative Act', author: 'Rick Rubin', date: '18 OCT 2026', locator: 'P. 063',
    tags: ['attention', 'process'], relatedIds: ['fragment-03', 'fragment-06'], variant: 'fold',
  },
  {
    id: 'fragment-02', type: 'Highlight',
    body: 'Cities, like dreams, are made of desires and fears, even if the thread of their discourse is secret, their rules are absurd, their perspectives deceitful, and everything conceals something else.',
    annotation: 'The same streets feel different depending on what I am carrying that day.',
    book: 'Invisible Cities', author: 'Italo Calvino', date: '02 OCT 2026', locator: 'P. 042',
    tags: ['memory', 'place'], relatedIds: ['fragment-05', 'fragment-08'], variant: 'index',
  },
  {
    id: 'fragment-03', type: 'Reflection',
    body: 'Seeing comes before words. The child looks and recognizes before it can speak.',
    annotation: 'I want to practise looking without immediately deciding what I have seen.',
    book: 'Ways of Seeing', author: 'John Berger', date: '21 SEP 2026', locator: 'CH. 02 · P. 029',
    tags: ['attention', 'seeing', 'change'], relatedIds: ['fragment-01', 'fragment-04', 'fragment-07'], variant: 'hero',
  },
  {
    id: 'fragment-04', type: 'Margin note',
    body: 'Refining our sensitivity to tune in to the more subtle notes. Looking for what draws us in and what pushes us away.',
    annotation: 'Leave the first draft alone for a little longer. Let it show its shape.',
    book: 'The Creative Act', author: 'Rick Rubin', date: '14 SEP 2026', locator: 'P. 118',
    tags: ['making', 'patience'], relatedIds: ['fragment-03', 'fragment-07'], variant: 'wide',
  },
  {
    id: 'fragment-05', type: 'Highlight',
    body: 'Suppose I were to begin by saying that I had fallen in love with a color.',
    annotation: 'A small reminder that a fascination can become a lens, not just an object.',
    book: 'Bluets', author: 'Maggie Nelson', date: '02 SEP 2026', locator: 'P. 018',
    tags: ['colour', 'perception'], relatedIds: ['fragment-02', 'fragment-08'], variant: 'strip',
  },
  {
    id: 'fragment-06', type: 'Reflection',
    body: "I've never done anything but dream. This, and this alone, has been the meaning of my life. My only real concern has been my inner life.",
    annotation: 'I am learning not to fill every pause with another input.',
    book: 'The Book of Disquiet', author: 'Fernando Pessoa', date: '27 AUG 2026', locator: 'P. 113',
    tags: ['solitude', 'quiet'], relatedIds: ['fragment-01', 'fragment-07'], variant: 'fold',
  },
  {
    id: 'fragment-07', type: 'Margin note',
    body: 'It is good to have an end to journey towards; but it is the journey that matters, in the end.',
    annotation: 'Return to the page after the first impression has faded.',
    book: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin', date: '12 AUG 2026', locator: 'P. 075',
    tags: ['language', 'return'], relatedIds: ['fragment-03', 'fragment-04', 'fragment-06'], variant: 'index',
  },
  {
    id: 'fragment-08', type: 'Highlight',
    body: 'The sound of the language is where it all begins. The test of a sentence is, Does it sound right?',
    annotation: 'A thought to keep nearby when certainty starts to feel too comfortable.',
    book: 'Steering the Craft', author: 'Ursula K. Le Guin', date: '04 AUG 2026', locator: 'P. 051',
    tags: ['perspective', 'wonder'], relatedIds: ['fragment-02', 'fragment-05'], variant: 'wide',
  },

  {
    id: 'fragment-10', type: 'Highlight',
    body: 'In August 1992, when the dog days were drawing to an end, I set off to walk the county of Suffolk, in the hope of dispelling the emptiness that takes hold of me whenever I have completed a long stint of work.',
    annotation: 'Distance changes the scale of thought. Some ideas need to be seen from farther away.',
    book: 'The Rings of Saturn', author: 'W. G. Sebald', date: '03 JUL 2026', locator: 'P. 121',
    tags: ['distance', 'landscape'], relatedIds: ['fragment-09'], variant: 'hero',
  },
  {
    id: 'fragment-11', type: 'Margin note',
    body: 'I am the indifferent narrator of my autobiography without events, of my history without a life.',
    annotation: 'A reminder that today’s heaviness is not a verdict.',
    book: 'The Book of Disquiet', author: 'Fernando Pessoa', date: '22 AUG 2026', locator: 'P. 084',
    tags: ['weather', 'self'], relatedIds: ['fragment-06'], variant: 'wide',
  },
  {
    id: 'fragment-12', type: 'Reflection',
    body: 'And so I fell in love with a color—in this case, the color blue—as if falling under a spell, a spell I fought to stay under and get out from under, in turns.',
    annotation: 'Maybe that betrayal is the point: language makes a new object beside the first one.',
    book: 'Bluets', author: 'Maggie Nelson', date: '10 SEP 2026', locator: 'P. 032',
    tags: ['colour', 'language'], relatedIds: ['fragment-05'], variant: 'fold',
  },
  {
    id: 'fragment-13', type: 'Highlight',
    body: 'You take delight not in a city’s seven or seventy wonders, but in the answer it gives to a question of yours.',
    annotation: 'Memory behaves more like a pressure than a photograph.',
    book: 'Invisible Cities', author: 'Italo Calvino', date: '08 OCT 2026', locator: 'P. 058',
    tags: ['memory', 'attention'], relatedIds: ['fragment-02', 'fragment-10'], variant: 'strip',
  },
  {
    id: 'fragment-14', type: 'Margin note',
    body: 'The house shelters daydreaming, the house protects the dreamer, the house allows one to dream in peace.',
    annotation: 'I keep returning to the idea that space is a silent set of instructions.',
    book: 'The Poetics of Space', author: 'Gaston Bachelard', date: '24 NOV 2026', locator: 'P. 041',
    tags: ['space', 'dwelling'], relatedIds: ['fragment-13'], variant: 'index',
  },
  {
    id: 'fragment-15', type: 'Reflection',
    body: "We never tell the story whole because a life isn't a story; it's a whole Milky Way of events and we are forever picking out constellations from it to fit who and where we are.",
    annotation: 'I trust narrative because it lets me approach things obliquely.',
    book: 'The Faraway Nearby', author: 'Rebecca Solnit', date: '20 NOV 2026', locator: 'P. 067',
    tags: ['story', 'weight'], relatedIds: ['fragment-14'], variant: 'wide',
  },
  {
    id: 'fragment-16', type: 'Highlight',
    body: 'For ten years I followed the peregrine. I was possessed by it. It was a grail to me.',
    annotation: 'The bird corrects my abstraction. Looking long enough returns me to the actual.',
    book: 'The Peregrine', author: 'J. A. Baker', date: '18 MAY 2026', locator: 'P. 049',
    tags: ['attention', 'wildness'], relatedIds: ['fragment-03', 'fragment-15'], variant: 'hero',
  },
  {
    id: 'fragment-17', type: 'Margin note',
    body: "A good writer, like a good reader, has a mind's ear.",
    annotation: 'I want questions I can return to without exhausting them.',
    book: 'Steering the Craft', author: 'Ursula K. Le Guin', date: '28 JUL 2026', locator: 'CH. 04 · P. 083',
    tags: ['question', 'return'], relatedIds: ['fragment-08'], variant: 'fold',
  },
  {
    id: 'fragment-18', type: 'Reflection',
    body: 'How we spend our days is, of course, how we spend our lives.',
    annotation: 'Writing as motor memory. The page teaches the body how to think.',
    book: 'The Writing Life', author: 'Annie Dillard', date: '06 NOV 2026', locator: 'P. 024',
    tags: ['writing', 'craft'], relatedIds: ['fragment-15'], variant: 'strip',
  },
  {
    id: 'fragment-19', type: 'Highlight',
    body: 'In terms of priority, inspiration comes first. You come next. The audience comes last.',
    annotation: 'What I save changes what I notice next.',
    book: 'The Creative Act', author: 'Rick Rubin', date: '22 OCT 2026', locator: 'P. 142',
    tags: ['archive', 'attention'], relatedIds: ['fragment-01', 'fragment-13'], variant: 'index',
  },
  {
    id: 'fragment-09', type: 'Reflection',
    body: 'What would we be without memory? We would not be capable of the simplest thoughts, the most sensitive heart would lose the ability to show affection, our existence would be a mere never-ending chain of meaningless moments, and there would be not the faintest trace of the past.',
    annotation: 'The margin notes from three years ago argue with the ones I wrote last week.',
    book: 'The Rings of Saturn', author: 'W. G. Sebald', date: '19 JUL 2026', locator: 'P. 097',
    tags: ['return', 'memory'], relatedIds: ['fragment-02', 'fragment-06'], variant: 'strip',
  },
  {
    id: 'fragment-20', type: 'Highlight',
    body: 'If you want to be a writer, you must do two things above all others: read a lot and write a lot.',
    annotation: 'Presence is a craft before it is a result.',
    book: 'On Writing', author: 'Stephen King', date: '03 MAR 2026', locator: 'P. 010',
    tags: ['writing', 'presence'], relatedIds: ['fragment-08'], variant: 'fold',
  },
  {
    id: 'fragment-21', type: 'Reflection',
    body: 'The world is not a collection of things, it is a collection of events.',
    annotation: 'Time changes with attention, memory, and distance.',
    book: 'The Order of Time', author: 'Carlo Rovelli', date: '14 AUG 2026', locator: 'P. 001',
    tags: ['time', 'physics'], relatedIds: ['fragment-13'], variant: 'strip',
  },
  {
    id: 'fragment-22', type: 'Margin note',
    body: "Nowhere in a zoo can a stranger encounter the look of an animal. At the most, the animal's gaze flickers and passes on. They look sideways. They look blindly beyond.",
    annotation: 'Looking carefully is a moral as well as aesthetic practice.',
    book: 'About Looking', author: 'John Berger', date: '02 SEP 2026', locator: 'P. 003',
    tags: ['looking', 'care'], relatedIds: ['fragment-03'], variant: 'index',
  },
  {
    id: 'fragment-23', type: 'Highlight',
    body: 'You have power over your mind — not outside events. Realize this, and you will find strength.',
    annotation: 'A quiet sentence to return to when the day becomes noisy.',
    book: 'Meditations', author: 'Marcus Aurelius', date: '08 APR 2026', locator: 'P. 071',
    tags: ['mind', 'practice'], relatedIds: ['fragment-11'], variant: 'hero',
  },
  {
    id: 'fragment-24', type: 'Reflection',
    body: 'Why were the things that were closest so often the hardest to see?',
    annotation: 'Ethics lives at the scale of ordinary decisions.',
    book: 'Small Things Like These', author: 'Claire Keegan', date: '10 DEC 2026', locator: 'P. 036',
    tags: ['choice', 'ethics'], relatedIds: ['fragment-15'], variant: 'wide',
  },
  {
    id: 'fragment-25', type: 'Margin note',
    body: "Leave the door open for the unknown, the door into the dark. That's where the most important things come from, where you yourself came from, and where you will go.",
    annotation: 'Lostness can be a method.',
    book: 'A Field Guide to Getting Lost', author: 'Rebecca Solnit', date: '22 OCT 2026', locator: 'P. 142',
    tags: ['lostness', 'attention'], relatedIds: ['fragment-10'], variant: 'fold',
  },
  {
    id: 'fragment-26', type: 'Highlight',
    body: 'Some years ago, a temporary inability to sleep, referable to a distressing impression, caused me to walk about the streets all night, for a series of several nights.',
    annotation: 'Night changes both the city and the person inside it.',
    book: 'Night Walks', author: 'Charles Dickens', date: '17 NOV 2026', locator: 'P. 088',
    tags: ['night', 'walking'], relatedIds: ['fragment-16'], variant: 'strip',
  },
  {
    id: 'fragment-27', type: 'Reflection',
    body: 'A kind of joy came upon him, as if borne in on a summer breeze. He dimly recalled that he had been thinking of failure—as if it mattered.',
    annotation: 'Fullness does not require spectacle.',
    book: 'Stoner', author: 'John Williams', date: '11 JAN 2026', locator: 'P. 213',
    tags: ['life', 'quiet'], relatedIds: ['fragment-15'], variant: 'index',
  },
  {
    id: 'fragment-28', type: 'Margin note',
    body: 'Each tree, every part of each tree, has only one perfect use.',
    annotation: 'Material keeps a different memory from language.',
    book: 'The Soul of a Tree', author: 'George Nakashima', date: '05 OCT 2026', locator: 'P. 044',
    tags: ['craft', 'memory'], relatedIds: ['fragment-18'], variant: 'hero',
  },
  {
    id: 'fragment-29', type: 'Highlight',
    body: 'Quality is neither mind nor matter, but a third entity independent of the other two... even though Quality cannot be defined, you know what it is.',
    annotation: 'Use reveals value.',
    book: 'Zen and the Art of Motorcycle Maintenance', author: 'Robert M. Pirsig', date: '26 JUN 2026', locator: 'P. 151',
    tags: ['quality', 'craft'], relatedIds: ['fragment-27'], variant: 'wide',
  },
  {
    id: 'fragment-30', type: 'Reflection',
    body: 'The answer must be, I think, that beauty and grace are performed whether or not we will or sense them. The least we can do is try to be there.',
    annotation: 'Attention narrows and widens at once.',
    book: 'Pilgrim at Tinker Creek', author: 'Annie Dillard', date: '19 MAY 2026', locator: 'P. 097',
    tags: ['seeing', 'attention'], relatedIds: ['fragment-16'], variant: 'fold',
  },
  {
    id: 'fragment-31', type: 'Highlight',
    body: "Manuscripts don't burn.",
    annotation: 'Language as shelter.',
    book: 'The Master and Margarita', author: 'Mikhail Bulgakov', date: '02 FEB 2026', locator: 'P. 112',
    tags: ['language', 'shelter'], relatedIds: ['fragment-07'], variant: 'fold',
  },
  {
    id: 'fragment-32', type: 'Reflection',
    body: 'There is a central quality which is the root criterion of life and spirit in a man, a town, a building, a wilderness. This quality is objective and precise, but it cannot be named.',
    annotation: 'Contradiction as a sign of depth.',
    book: 'The Timeless Way of Building', author: 'Christopher Alexander', date: '18 OCT 2026', locator: 'P. 301',
    tags: ['place', 'pattern'], relatedIds: ['fragment-08'], variant: 'strip',
  },
  {
    id: 'fragment-33', type: 'Margin note',
    body: 'I often come out here, said Uncle Kasimir, it makes me feel that I am a long way away, though I never quite know from where.',
    annotation: 'Departure can be a form of re-entry.',
    book: 'The Emigrants', author: 'W. G. Sebald', date: '16 SEP 2026', locator: 'P. 044',
    tags: ['departure', 'return'], relatedIds: ['fragment-10'], variant: 'index',
  },
  {
    id: 'fragment-34', type: 'Highlight',
    body: 'Put aside the desire to judge immediately, acquire the habit of just looking.',
    annotation: 'Craft knowledge lives in the body first.',
    book: 'The Unknown Craftsman', author: 'Sōetsu Yanagi', date: '12 JUL 2026', locator: 'P. 068',
    tags: ['craft', 'body'], relatedIds: ['fragment-18'], variant: 'hero',
  },
  {
    id: 'fragment-35', type: 'Reflection',
    body: 'Were it not for shadows, there would be no beauty.',
    annotation: 'Restraint as architecture.',
    book: 'In Praise of Shadows', author: 'Junichiro Tanizaki', date: '05 JUN 2026', locator: 'P. 026',
    tags: ['beauty', 'restraint'], relatedIds: ['fragment-10'], variant: 'wide',
  },
  {
    id: 'fragment-36', type: 'Margin note',
    body: 'The city is a complex receptacle for maximizing the possibilities of human interaction and passing on the contents of civilization.',
    annotation: 'No single reading is enough.',
    book: 'The City in History', author: 'Lewis Mumford', date: '27 APR 2026', locator: 'P. 181',
    tags: ['city', 'reading'], relatedIds: ['fragment-13'], variant: 'strip',
  },
  {
    id: 'fragment-37', type: 'Highlight',
    body: 'An archive presupposes an archivist, a hand that collects and classifies.',
    annotation: 'The archive is shaped by omission.',
    book: 'The Archive', author: 'Arlette Farge', date: '11 MAR 2026', locator: 'P. 073',
    tags: ['archive', 'selection'], relatedIds: ['fragment-19'], variant: 'index',
  },
  {
    id: 'fragment-38', type: 'Reflection',
    body: 'différance is literally neither a word nor a concept.',
    annotation: 'Annotation as ownership of meaning.',
    book: 'The Margins of Philosophy', author: 'Jacques Derrida', date: '21 JAN 2026', locator: 'P. 097',
    tags: ['margin', 'text'], relatedIds: ['fragment-17'], variant: 'fold',
  },
  {
    id: 'fragment-39', type: 'Margin note',
    body: 'Who he really is, or was, lies somewhere in between.',
    annotation: 'Repetition as emphasis.',
    book: 'The Long Take', author: 'Robin Robertson', date: '09 DEC 2025', locator: 'P. 052',
    tags: ['repetition', 'attention'], relatedIds: ['fragment-13'], variant: 'wide',
  },
  {
    id: 'fragment-40', type: 'Highlight',
    body: 'When I was fifteen, I got hepatitis. It started in the fall and lasted until spring.',
    annotation: 'Reading continues in the margin.',
    book: 'The Reader', author: 'Bernhard Schlink', date: '14 NOV 2025', locator: 'P. 118',
    tags: ['annotation', 'reading'], relatedIds: ['fragment-01'], variant: 'hero',
  },
];
