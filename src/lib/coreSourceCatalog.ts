import type { CorePlatform } from '../types/coreSourceSync.ts';

type CatalogEntry = { id: string; platform: CorePlatform; name: string; handle: string | null };
const x = (id: string, name: string, handle: string | null): CatalogEntry => ({ id: `x-${id}`, platform: 'x', name, handle });
const youtube = (id: string, name: string): CatalogEntry => ({ id: `youtube-${id}`, platform: 'youtube', name, handle: null });

export const CORE_SOURCE_CATALOG: readonly CatalogEntry[] = [
  x('sam-altman', 'Sam Altman', '@sama'),
  x('dario-amodei', 'Dario Amodei', '@DarioAmodei'),
  x('demis-hassabis', 'Demis Hassabis', '@demishassabis'),
  x('andrej-karpathy', 'Andrej Karpathy', '@karpathy'),
  x('elad-gil', 'Elad Gil', '@eladgil'),
  x('fei-fei-li', '李飞飞', '@drfeifei'),
  x('yann-lecun', '杨立昆', '@ylecun'),
  x('yoshua-bengio', 'Yoshua Bengio', '@Yoshua_Bengio'),
  x('satya-nadella', 'Satya Nadella', '@satyanadella'),
  x('sundar-pichai', 'Sundar Pichai', '@sundarpichai'),
  x('elon-musk', 'Elon Musk', '@elonmusk'),
  x('mark-zuckerberg', 'Mark Zuckerberg', '@finkd'),
  x('koray-kavukcuoglu', 'Koray Kavukcuoglu', null),
  youtube('openai', 'OpenAI'),
  youtube('anthropic', 'Anthropic'),
  youtube('deepmind', 'Google DeepMind'),
  youtube('nvidia', 'NVIDIA'),
];
