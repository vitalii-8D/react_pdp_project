export interface DemoItem {
  id: string;
  title: string;
  subtitle: string;
  // Deterministic accent for the avatar, so the demo needs no image hosting.
  hue: number;
}

const NAMED: Array<[string, string]> = [
  ['Facebook', 'Social network'],
  ['Face ID', 'Biometric authentication'],
  ['Factorio', 'Factory building game'],
  ['Fact sheet', 'Document template'],
  ['Factory Girl', 'Film, 2006'],
  ['Foo Fighters', 'Rock band'],
  ['Food delivery', 'Service category'],
  ['Fool for Love', 'Play by Sam Shepard'],
  ['Foolproof', 'Adjective'],
  ['Football', 'Sport'],
  ['Footnote', 'Typography'],
  ['Fork', 'Version control concept'],
  ['Forest', 'Ecosystem'],
  ['Format', 'Verb'],
  ['Forum', 'Discussion board'],
  ['Figma', 'Design tool'],
  ['Firefox', 'Web browser'],
  ['Flutter', 'UI toolkit'],
  ['Docker', 'Container platform'],
  ['Dart', 'Programming language'],
  ['React', 'UI library'],
  ['Redux', 'State container'],
  ['Remix', 'Full-stack framework'],
  ['Tailwind', 'CSS framework'],
  ['TypeScript', 'Typed JavaScript'],
];

// "cat" matches exactly 500 entries: the worst case for the dropdown (situation 5).
const CAT_COUNT = 500;

const DATASET: DemoItem[] = [
  ...NAMED.map(([title, subtitle], index) => ({
    id: `named-${index}`,
    title,
    subtitle,
    hue: (index * 47) % 360,
  })),
  ...Array.from({ length: CAT_COUNT }, (_, index) => ({
    id: `cat-${index}`,
    title: `Cat #${String(index + 1).padStart(3, '0')}`,
    subtitle: index % 2 === 0 ? 'Domestic shorthair' : 'Maine coon',
    hue: (index * 13) % 360,
  })),
];

export function searchDemoItems(query: string): DemoItem[] {
  const needle = query.trim().toLowerCase();

  if (!needle) {
    return [];
  }

  return DATASET.filter((item) => item.title.toLowerCase().includes(needle));
}
