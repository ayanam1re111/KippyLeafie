export type ShelfDisplayBook = {
  id?: string;
  isbn?: string | null;
  totalPages?: number | null;
  status?: 'want_to_read' | 'reading' | 'finished';
  createdAt?: string;
  updatedAt?: string;
  no: string;
  slug: string;
  title: string;
  author: string;
  date: string;
  cover: string;
  summary: string;
  category: string[];
  description: string[];
  notes: string[];
};

export const shelfDisplayBooks: ShelfDisplayBook[] = [
  {
    no: '001', slug: 'invisible-cities', title: 'Invisible Cities', author: 'Italo Calvino', date: 'Jan 2024', cover: '/covers/cover-01.jpg',
    summary: 'Cities made of memory, desire, signs, and thin air, each one less a place than a way of thinking.',
    category: ['FICTION', 'ITALIAN LITERATURE', '1972', '165 PAGES'],
    description: [
      'Cities made of memory, desire, signs, and thin air. Calvino builds each city as a thought experiment rather than a place, letting the reader feel how description can become architecture.',
      'The book reads like an archive of possible ways to see. Its fragments reward returning: each city feels less like a chapter and more like an object pulled from a drawer.',
    ],
    notes: ['The city as a model for memory, not geography.', 'Repetition turns description into structure.', 'Best read slowly, one city at a time.'],
  },
  {
    no: '002', slug: 'a-book-of-ideas', title: 'A Book of Ideas', author: 'A31', date: 'Jan 2024', cover: '/covers/cover-02.jpg',
    summary: 'A working notebook of forms, prompts, and visual references, treating ideas as material objects to sort and return to.',
    category: ['DESIGN', 'REFERENCE', '2021', '240 PAGES'],
    description: [
      'A working notebook of forms, prompts, and visual references. It treats ideas as material objects: something to sort, test, and return to.',
      'The value is in the gaps between examples. The page becomes a wall where fragments can be compared before they become conclusions.',
    ],
    notes: ['Collect before judging.', 'A good archive invites rearrangement.', 'The grid is a thinking tool.'],
  },
  {
    no: '003', slug: 'ways-of-seeing', title: 'Ways of Seeing', author: 'John Berger', date: 'Dec 2024', cover: '/covers/cover-03.jpg',
    summary: 'Seeing comes before words, and every image carries ownership, desire, and power.',
    category: ['ESSAYS', 'ART CRITICISM', '1972', '176 PAGES'],
    description: [
      'Berger begins with the simple but disruptive claim that seeing comes before words. The book then shows how images are never neutral; they carry ownership, desire, and power.',
      'Its short chapters make the argument feel immediate. The visual examples do not decorate the text — they are part of the reasoning.',
    ],
    notes: ['An image is an argument.', 'Mystification often protects value.', 'Looking is a learned behavior.'],
  },
  {
    no: '004', slug: 'the-creative-act', title: 'The Creative Act', author: 'Rick Rubin', date: 'Dec 2024', cover: '/covers/cover-04.jpg',
    summary: 'Creativity begins with attention: notice first, name later, and let the work grow from there.',
    category: ['CREATIVITY', 'PROCESS', '2023', '288 PAGES'],
    description: [
      'A book about attention rather than production. Rubin keeps returning to the idea that the artist’s real work is to notice what is already there.',
      'The fragmented structure makes it useful as a recurring prompt rather than a manual. Each short passage is a small adjustment to perception.',
    ],
    notes: ['Creativity begins with attention.', 'The archive is a way of extending memory.', 'Remove before adding.'],
  },
  {
    no: '005', slug: 'on-love', title: 'On Love', author: 'Alain de Botton', date: 'Nov 2024', cover: '/covers/cover-05.jpg',
    summary: 'A relationship becomes a way to test how thought behaves when it attaches itself to another person.',
    category: ['ESSAYS', 'PHILOSOPHY', '1993', '208 PAGES'],
    description: [
      'A novel-essay about the way desire and ordinariness coexist. De Botton uses a relationship to test how thought behaves when it is attached to another person.',
      'The story is less about romance than about interpretation: how we narrate another person, and how quickly that narration becomes fixed.',
    ],
    notes: ['We fall in love with a constructed person.', 'Intimacy changes the scale of detail.', 'Love is also an epistemology.'],
  },
  {
    no: '006', slug: 'the-rings-of-saturn', title: 'The Rings of Saturn', author: 'W. G. Sebald', date: 'Nov 2024', cover: '/covers/cover-06.jpg',
    summary: 'A walking tour through Suffolk becomes a meditation on history, memory, and decay.',
    category: ['FICTION', 'ESSAYS', '1995', '296 PAGES'],
    description: [
      'A walking tour through Suffolk becomes a meditation on history, memory, and decay. Sebald’s prose keeps dissolving the border between documentary and dream.',
      'The photographs do not explain the text; they make the text feel recovered. The book reads like an archive that has been left out in the weather.',
    ],
    notes: ['Landscape stores memory.', 'The footnote can be emotional.', 'Walking is a way of indexing thought.'],
  },
  {
    no: '007', slug: 'the-poetics-of-space', title: 'The Poetics of Space', author: 'Gaston Bachelard', date: 'Oct 2024', cover: '/covers/cover-07.jpg',
    summary: 'Space becomes a way to understand imagination, from rooms and drawers to corners and vastness.',
    category: ['PHILOSOPHY', 'ARCHITECTURE', '1958', '288 PAGES'],
    description: [
      'Bachelard begins with the house and expands outward into drawers, corners, shells, and vastness. Space becomes a way to understand imagination.',
      'The book is less an argument than a set of rooms. Each chapter opens another small interior and asks how the mind lives there.',
    ],
    notes: ['Intimate space is a cognitive instrument.', 'The drawer is a model for memory.', 'Scale changes thought.'],
  },
  {
    no: '008', slug: 'a-pattern-language', title: 'A Pattern Language', author: 'Christopher Alexander', date: 'Oct 2024', cover: '/covers/cover-08.jpg',
    summary: 'A catalog of patterns for building humane places through small, lived architectural decisions.',
    category: ['DESIGN', 'ARCHITECTURE', '1977', '352 PAGES'],
    description: [
      'A catalog of patterns for building humane places. The value is not in any single rule, but in the way the patterns let large decisions be broken into lived details.',
      'It treats design as a language rather than a style. Each pattern is a small agreement between space and behavior.',
    ],
    notes: ['Patterns are reusable decisions.', 'Good space supports informal life.', 'Details accumulate into atmosphere.'],
  },
  {
    no: '009', slug: 'notes-on-camp', title: 'Notes on Camp', author: 'Susan Sontag', date: 'Sep 2024', cover: '/covers/cover-09.jpg',
    summary: 'Camp is less a style than a way of seeing the relationship between seriousness and artifice.',
    category: ['ESSAYS', 'CULTURE', '1964', '128 PAGES'],
    description: [
      'Sontag’s famous attempt to describe taste without flattening it. Camp is presented not simply as style, but as a way of seeing the relationship between seriousness and artifice.',
      'The essay remains useful because it resists a fixed definition. It names a sensibility while showing how quickly naming changes it.',
    ],
    notes: ['Taste is a form of attention.', 'Irony is not the absence of sincerity.', 'Categories create new possibilities.'],
  },
  {
    no: '010', slug: 'wabi-sabi-for-artists-designers-poets-philosophers', title: 'Wabi-Sabi for Artists, Designers, Poets & Philosophers', author: 'Leonard Koren', date: 'Aug 2024', cover: '/covers/cover-10.jpg',
    summary: 'Beauty can emerge from impermanence, imperfection, weather, use, and time.',
    category: ['DESIGN', 'PHILOSOPHY', '1994', '96 PAGES'],
    description: [
      'A compact introduction to beauty built from impermanence and imperfection. Koren keeps the idea open enough to remain useful across design, writing, and daily life.',
      'The book is strongest when it stays concrete: material change, weather, use, and time as collaborators rather than enemies.',
    ],
    notes: ['Finish can be a form of denial.', 'Use changes meaning.', 'Beauty is not the same as polish.'],
  },
  {
    no: '011', slug: 'the-garden-against-time', title: 'The Garden Against Time', author: 'Olivia Laing', date: 'Aug 2024', cover: '/covers/cover-11.jpg',
    summary: 'A garden is a negotiated future, made and remade through care, season, and attention.',
    category: ['ESSAYS', 'NATURE', '2024', '320 PAGES'],
    description: [
      'A book about gardens as places where time becomes visible. Laing moves between history, politics, and personal observation without losing the physical presence of plants and seasons.',
      'The garden becomes a model for care: something made and remade, never finished, always responding to conditions outside the maker.',
    ],
    notes: ['A garden is a negotiated future.', 'Care is a form of attention.', 'Growth is not progress.'],
  },
  {
    no: '012', slug: 'brancusi', title: 'Brancusi', author: 'Brancusi', date: 'Aug 2024', cover: '/covers/cover-12.jpg',
    summary: 'Reduction clarifies: refinement is the discipline of leaving only what supports the form.',
    category: ['ART', 'SCULPTURE', '1974', '180 PAGES'],
    description: [
      'A visual study of reduction, balance, and material. Brancusi’s work shows how much can be removed before an object stops being itself.',
      'The book is useful as a reminder that refinement is not decoration. It is the discipline of leaving only what supports the form.',
    ],
    notes: ['Reduction clarifies.', 'The base is part of the work.', 'Silhouette can carry meaning.'],
  },
  {
    no: '013', slug: 'on-photography', title: 'On Photography', author: 'Susan Sontag', date: 'Mar 2024', cover: '/covers/cover-13.jpg',
    summary: 'To photograph is to frame the world, but also to change what we notice and what replaces experience.',
    category: ['ESSAYS', 'PHOTOGRAPHY', '1977', '176 PAGES'],
    description: [
      'A skeptical, restless book about what cameras do to experience. Sontag keeps asking whether recording the world protects it, consumes it, or changes what we notice.',
      'The essays feel even sharper now: every claim about images has become more urgent in an environment built from them.',
    ],
    notes: ['To photograph is to frame.', 'Images can replace experience.', 'Archives are also arguments.'],
  },
  {
    no: '014', slug: 'on-writing', title: 'On Writing', author: 'Ursula K. Le Guin', date: 'Jul 2026', cover: '/covers/cover-14.jpg',
    summary: 'Style is the shape thinking takes on the page, and craft makes freedom possible.',
    category: ['WRITING', 'CRAFT', '2015', '176 PAGES'],
    description: [
      'A practical and philosophical guide to prose. Le Guin treats style not as ornament but as the shape thinking takes on the page.',
      'The exercises make the book participatory. It is less a set of instructions than a workshop in how attention becomes language.',
    ],
    notes: ['Rhythm is meaning.', 'Craft makes freedom possible.', 'Revision is re-seeing.'],
  },
  {
    no: '015', slug: 'the-left-hand-of-darkness', title: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin', date: 'Jul 2026', cover: '/covers/cover-15.jpg',
    summary: 'Worldbuilding becomes ethical reasoning, altering identity, politics, trust, and survival.',
    category: ['FICTION', 'SCIENCE FICTION', '1969', '304 PAGES'],
    description: [
      'A novel about politics, gender, and the limits of understanding. Le Guin builds a world where assumptions about identity are changed before the story begins.',
      'The cold landscape is not backdrop; it is part of the book’s argument about distance, trust, and survival.',
    ],
    notes: ['Worldbuilding is ethical reasoning.', 'Difference changes grammar.', 'Trust is built slowly.'],
  },
  {
    no: '016', slug: 'the-faraway-nearby', title: 'The Faraway Nearby', author: 'Rebecca Solnit', date: 'Nov 2026', cover: '/covers/cover-16.jpg',
    summary: 'Story is a container for carrying what would otherwise be too heavy to hold directly.',
    category: ['ESSAYS', 'MEMOIR', '2013', '256 PAGES'],
    description: [
      'A book about storytelling, illness, distance, and the way narrative holds what cannot be held directly. Solnit keeps returning to apricots, mirrors, and thresholds.',
      'The structure feels associative but precise. Each chapter moves between personal memory and larger questions about how stories save and distort.',
    ],
    notes: ['Story is a container.', 'Distance can be a form of care.', 'Metaphor is a tool for survival.'],
  },
  {
    no: '017', slug: 'the-peregrine', title: 'The Peregrine', author: 'J. A. Baker', date: 'May 2026', cover: '/covers/cover-17.jpg',
    summary: 'Attention is a craft; stay with one thing long enough and the world changes scale.',
    category: ['NATURE', 'ATTENTION', '1967', '256 PAGES'],
    description: [
      'An intense record of watching peregrines over months. Baker’s language becomes sharper as his attention deepens, until looking itself feels like flight.',
      'The book is not only about birds. It is about the discipline of staying with one thing long enough for the world to change scale.',
    ],
    notes: ['Attention is a craft.', 'Precision can become lyric.', 'The observer is changed.'],
  },
  {
    no: '018', slug: 'the-writing-life', title: 'The Writing Life', author: 'Annie Dillard', date: 'Nov 2026', cover: '/covers/cover-18.jpg',
    summary: 'Writing asks for time, precision, and the discipline of attention.',
    category: ['WRITING', 'MEMOIR', '1989', '128 PAGES'],
    description: [
      'A severe, luminous book about what writing asks from a life. Dillard gives no comfort, but she gives a standard.',
      'Its power comes from compression. Every sentence seems to have passed through the same discipline it describes.',
    ],
    notes: ['The work makes its own demands.', 'Time is material.', 'Attention is not optional.'],
  },
];
