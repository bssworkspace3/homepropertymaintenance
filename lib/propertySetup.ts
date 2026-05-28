import { supabase } from './supabase';

export const DEFAULT_CATEGORIES = [
  { name: 'Appliances',            icon: 'grid-outline',                       color: '#6366F1' },
  { name: 'HVAC',                  icon: 'snow-outline',                       color: '#0284C7' },
  { name: 'Plumbing',              icon: 'water-outline',                      color: '#0891B2' },
  { name: 'Electrical',            icon: 'flash-outline',                      color: '#D97706' },
  { name: 'Security / Camera',     icon: 'shield-checkmark-outline',           color: '#7C3AED' },
  { name: 'Lawn / Garden',         icon: 'leaf-outline',                       color: '#16A34A' },
  { name: 'Pest Control',          icon: 'bug-outline',                        color: '#DC2626' },
  { name: 'Cleaning',              icon: 'sparkles-outline',                   color: '#0D9488' },
  { name: 'Pool / Spa',            icon: 'water-outline',                      color: '#0369A1' },
  { name: 'Garage',                icon: 'car-outline',                        color: '#475569' },
  { name: 'Interior / Exterior',   icon: 'home-outline',                       color: '#B45309' },
  { name: 'Miscellaneous',         icon: 'ellipsis-horizontal-circle-outline', color: '#6B7280' },
  { name: 'Periodic Inspection',   icon: 'calendar-outline',                   color: '#0891B2' },
];

export const ALL_SUBCATEGORY_DEFAULTS: Record<string, { name: string; icon: string }[]> = {
  'appliances': [
    { name: 'Refrigerator',   icon: 'thermometer-outline' },
    { name: 'Oven',           icon: 'flame-outline' },
    { name: 'Microwave',      icon: 'radio-outline' },
    { name: 'Washer',         icon: 'water-outline' },
    { name: 'Dryer',          icon: 'sunny-outline' },
    { name: 'Dishwasher',     icon: 'sparkles-outline' },
    { name: 'Cooktop',        icon: 'flame-outline' },
    { name: 'Chimney',        icon: 'cloud-outline' },
    { name: 'Wine Cooler',    icon: 'wine-outline' },
    { name: 'Ice Maker',      icon: 'snow-outline' },
  ],
  'hvac': [
    { name: 'Central Air Conditioner', icon: 'snow-outline' },
    { name: 'Furnace',                 icon: 'flame-outline' },
    { name: 'Heat Pump',               icon: 'sync-outline' },
    { name: 'Air Purifier',            icon: 'sparkles-outline' },
    { name: 'Thermostat',              icon: 'thermometer-outline' },
  ],
  'plumbing': [
    { name: 'Water Heaters',    icon: 'thermometer-outline' },
    { name: 'Faucets',          icon: 'water-outline' },
    { name: 'Toilets',          icon: 'water-outline' },
    { name: 'Sinks',            icon: 'water-outline' },
    { name: 'Garbage Disposals', icon: 'trash-outline' },
    { name: 'Pipes & Drains',   icon: 'git-network-outline' },
    { name: 'Sump Pumps',       icon: 'arrow-down-circle-outline' },
  ],
  'electrical': [
    { name: 'Electrical Panel',   icon: 'server-outline' },
    { name: 'Outlets & Switches', icon: 'power-outline' },
    { name: 'Lighting',           icon: 'bulb-outline' },
    { name: 'Circuit Breakers',   icon: 'git-network-outline' },
    { name: 'Ceiling Fans',       icon: 'sync-outline' },
    { name: 'Smoke Detectors',    icon: 'alert-circle-outline' },
    { name: 'Surge Protectors',   icon: 'shield-outline' },
  ],
  'security / camera': [
    { name: 'Cameras',                icon: 'camera-outline' },
    { name: 'Doorbell Cameras',       icon: 'videocam-outline' },
    { name: 'Security System',        icon: 'shield-checkmark-outline' },
    { name: 'Smart Locks',            icon: 'lock-closed-outline' },
    { name: 'Motion Sensors',         icon: 'walk-outline' },
    { name: 'Keypad / Control Panel', icon: 'apps-outline' },
    { name: 'Window Sensors',         icon: 'tablet-landscape-outline' },
  ],
  'lawn / garden': [
    { name: 'Lawn Mower',        icon: 'cut-outline' },
    { name: 'Lawn Trimmer',      icon: 'cut-outline' },
    { name: 'Sprinkler System',  icon: 'water-outline' },
    { name: 'Garden Tools',      icon: 'hammer-outline' },
    { name: 'Outdoor Furniture', icon: 'bed-outline' },
  ],
  'pest control': [
    { name: 'Indoor',     icon: 'home-outline' },
    { name: 'Outdoor',    icon: 'leaf-outline' },
    { name: 'Structural', icon: 'construct-outline' },
  ],
  'cleaning': [
    { name: 'Vacuum Cleaners',      icon: 'filter-outline' },
    { name: 'Carpet Cleaners',      icon: 'brush-outline' },
    { name: 'Pressure Washers',     icon: 'water-outline' },
    { name: 'Air Purifiers',        icon: 'sparkles-outline' },
    { name: 'Robot Cleaners',       icon: 'phone-portrait-outline' },
    { name: 'Brooms & Mops',        icon: 'construct-outline' },
    { name: 'Other Cleaning Tools', icon: 'construct-outline' },
  ],
  'pool / spa': [
    { name: 'Pool Pump',   icon: 'refresh-outline' },
    { name: 'Pool Filter', icon: 'filter-outline' },
    { name: 'Heater',      icon: 'flame-outline' },
    { name: 'Chlorinator', icon: 'flask-outline' },
    { name: 'Pool Lights', icon: 'bulb-outline' },
    { name: 'Spa',         icon: 'sparkles-outline' },
    { name: 'Pool Cleaner', icon: 'brush-outline' },
  ],
  'garage': [
    { name: 'Garage Door Opener', icon: 'home-outline' },
    { name: 'Garage Door',        icon: 'home-outline' },
    { name: 'Springs & Cables',   icon: 'link-outline' },
    { name: 'Sensors & Remotes',  icon: 'radio-outline' },
    { name: 'Storage Systems',    icon: 'cube-outline' },
    { name: 'Lighting',           icon: 'bulb-outline' },
    { name: 'Flooring',           icon: 'layers-outline' },
  ],
  'interior / exterior': [
    { name: 'Doors',            icon: 'home-outline' },
    { name: 'Windows',          icon: 'tablet-landscape-outline' },
    { name: 'Walls & Ceilings', icon: 'layers-outline' },
    { name: 'Flooring',         icon: 'layers-outline' },
    { name: 'Paint',            icon: 'color-palette-outline' },
    { name: 'Decks & Patios',   icon: 'home-outline' },
    { name: 'Fences',           icon: 'git-network-outline' },
  ],
  'miscellaneous': [
    { name: 'Ladders',          icon: 'reorder-four-outline' },
    { name: 'Toolbox / Tools',  icon: 'construct-outline' },
    { name: 'Generators',       icon: 'battery-charging-outline' },
    { name: 'Workbenches',      icon: 'hammer-outline' },
    { name: 'Shelving',         icon: 'layers-outline' },
    { name: 'Safety Equipment', icon: 'shield-outline' },
    { name: 'Other Items',      icon: 'ellipsis-horizontal-circle-outline' },
  ],
  'periodic inspection': [
    { name: 'HVAC Filter Change',        icon: 'snow-outline' },
    { name: 'Water Filter Replacement',  icon: 'water-outline' },
    { name: 'Dryer Vent Cleaning',       icon: 'sunny-outline' },
    { name: 'Pest Control',              icon: 'bug-outline' },
    { name: 'Lawn Maintenance',          icon: 'leaf-outline' },
    { name: 'HVAC Service',              icon: 'construct-outline' },
    { name: 'Water Heater Flush',        icon: 'thermometer-outline' },
    { name: 'Termite Inspection',        icon: 'search-outline' },
  ],
};

// Default appliances to seed per pest control subcategory
const PEST_CONTROL_DEFAULT_ITEMS: Record<string, string[]> = {
  'Indoor': [
    'Ant Control', 'Cockroach Control', 'Bed Bug Treatment',
    'Spider Control', 'Rodent Control',
  ],
  'Outdoor': [
    'Mosquito Control', 'Lawn Pest Control',
    'Wasp / Bee Removal', 'Flea & Tick Treatment',
  ],
  'Structural': [
    'Termite Treatment', 'Crawl Space Treatment',
    'Attic Pest Control', 'Exclusion / Sealing Entry Points',
  ],
};

export async function setupNewProperty(
  propertyId: string,
  userId: string
): Promise<void> {
  console.log('[propertySetup] setting up property:', propertyId);

  const { data: categories, error: catError } = await supabase
    .from('categories')
    .insert(
      DEFAULT_CATEGORIES.map(c => ({
        property_id: propertyId,
        user_id: userId,
        name: c.name,
        icon: c.icon,
        color: c.color,
      }))
    )
    .select();

  console.log('[propertySetup] categories created:', categories?.length, catError?.message);

  if (!categories) return;

  const seedSubcategories = async (catName: string, defaults: { name: string; icon: string }[]) => {
    const cat = categories.find(c => c.name === catName);
    if (!cat) return null;
    const { data } = await supabase.from('subcategories').insert(
      defaults.map(s => ({
        category_id: cat.id,
        property_id: propertyId,
        user_id: userId,
        name: s.name,
        icon: s.icon,
        is_default: true,
      }))
    ).select();
    return data;
  };

  for (const [key, defaults] of Object.entries(ALL_SUBCATEGORY_DEFAULTS)) {
    const canonicalName = DEFAULT_CATEGORIES.find(c => c.name.toLowerCase() === key)?.name;
    if (!canonicalName) continue;
    const subs = await seedSubcategories(canonicalName, defaults);

    // Seed default appliances for Pest Control subcategories
    if (key === 'pest control' && subs) {
      for (const sub of subs) {
        const items = PEST_CONTROL_DEFAULT_ITEMS[sub.name] ?? [];
        if (items.length === 0) continue;
        await supabase.from('appliances').insert(
          items.map(name => ({
            subcategory_id: sub.id,
            property_id: propertyId,
            user_id: userId,
            name,
            status: 'active',
          }))
        );
      }
    }
  }

  console.log('[propertySetup] complete');
}

// Maps old/variant names in DB → canonical DEFAULT_CATEGORIES name (lowercase)
const NAME_ALIASES: Record<string, string> = {
  'security':            'security / camera',
  'exterior / interior': 'interior / exterior',
};

export async function backfillDefaultCategories(propertyId: string): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user?.id) return false;
  const userId = session.user.id;

  const { data: existing } = await supabase
    .from('categories')
    .select('name')
    .eq('property_id', propertyId)
    .eq('user_id', userId);

  if (!existing) return false;

  const existingNormalized = new Set(
    existing.map((c: any) => NAME_ALIASES[c.name.toLowerCase()] ?? c.name.toLowerCase())
  );

  const missing = DEFAULT_CATEGORIES.filter(
    c => !existingNormalized.has(c.name.toLowerCase())
  );

  if (missing.length === 0) return false;

  await supabase.from('categories').insert(
    missing.map(c => ({
      property_id: propertyId,
      user_id: userId,
      name: c.name,
      icon: c.icon,
      color: c.color,
    }))
  );
  return true;
}

export async function backfillDefaultSubcategories(propertyId: string): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user?.id) return;
  const userId = session.user.id;

  const { data: cats } = await supabase
    .from('categories')
    .select('id, name')
    .eq('property_id', propertyId)
    .eq('user_id', userId);

  if (!cats) return;

  for (const cat of cats) {
    const key = cat.name.toLowerCase();
    const defaults = ALL_SUBCATEGORY_DEFAULTS[key];
    if (!defaults) continue;

    const defaultNameSet = new Set(defaults.map(d => d.name));

    const { data: existing } = await supabase
      .from('subcategories')
      .select('id, name, is_default')
      .eq('category_id', cat.id);

    // Delete is_default subcategories whose names don't belong to this category's defaults
    const wrongSubs = (existing ?? []).filter((s: any) => s.is_default && !defaultNameSet.has(s.name));
    if (wrongSubs.length > 0) {
      await supabase.from('subcategories').delete().in('id', wrongSubs.map((s: any) => s.id));
    }

    // Keep valid rows (correct defaults + user-added custom ones)
    const validExisting = (existing ?? []).filter((s: any) => !wrongSubs.some((w: any) => w.id === s.id));
    const validNames = new Set(validExisting.map((s: any) => s.name));
    const missing = defaults.filter(d => !validNames.has(d.name));

    let newSubs: any[] = [];
    if (missing.length > 0) {
      const { data } = await supabase.from('subcategories').insert(
        missing.map(s => ({
          category_id: cat.id,
          property_id: propertyId,
          user_id: userId,
          name: s.name,
          icon: s.icon,
          is_default: true,
        }))
      ).select();
      if (data) newSubs = data;
    }

    // Seed pest control items into subcategories that have none
    if (key === 'pest control') {
      const allSubs = [...validExisting, ...newSubs];
      for (const sub of allSubs) {
        const items = PEST_CONTROL_DEFAULT_ITEMS[sub.name] ?? [];
        if (items.length === 0) continue;
        const { data: existingItems } = await supabase
          .from('appliances').select('id').eq('subcategory_id', sub.id).limit(1);
        if (existingItems && existingItems.length > 0) continue;
        await supabase.from('appliances').insert(
          items.map(name => ({
            subcategory_id: sub.id,
            property_id: propertyId,
            user_id: userId,
            name,
            status: 'active',
          }))
        );
      }
    }
  }
}
