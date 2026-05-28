import { supabase } from './supabase';
import { backfillDefaultCategories, DEFAULT_CATEGORIES } from './propertySetup';

async function seedAppliancesIfMissing(userId: string, propertyId: string) {
  const { data: existingAppliances } = await supabase
    .from('appliances')
    .select('id')
    .eq('property_id', propertyId)
    .limit(1);

  if (existingAppliances && existingAppliances.length > 0) {
    console.log('[seed] appliances already exist, skipping backfill');
    return;
  }

  const { data: appliancesCat } = await supabase
    .from('categories')
    .select('id')
    .eq('property_id', propertyId)
    .eq('name', 'Appliances')
    .single();

  if (!appliancesCat) {
    console.log('[seed] no Appliances category found, skipping appliance backfill');
    return;
  }

  const { data: subs } = await supabase
    .from('subcategories')
    .insert([
      { user_id: userId, property_id: propertyId, category_id: appliancesCat.id, name: 'Refrigerator', icon: 'thermometer-outline', is_default: true },
      { user_id: userId, property_id: propertyId, category_id: appliancesCat.id, name: 'Washer', icon: 'water-outline', is_default: true },
      { user_id: userId, property_id: propertyId, category_id: appliancesCat.id, name: 'Dryer', icon: 'sunny-outline', is_default: true },
      { user_id: userId, property_id: propertyId, category_id: appliancesCat.id, name: 'Dishwasher', icon: 'sparkles-outline', is_default: true },
    ])
    .select();

  console.log('[seed] backfilled subcategories:', subs?.length);
  if (!subs) return;

  const fridgeSub = subs.find(s => s.name === 'Refrigerator');
  const washerSub = subs.find(s => s.name === 'Washer');

  if (fridgeSub) {
    const { data: fridgeAppliance } = await supabase
      .from('appliances')
      .insert({
        user_id: userId, property_id: propertyId, subcategory_id: fridgeSub.id,
        name: 'GE French Door Fridge', brand: 'GE', model_number: 'PFE28KMKES',
        serial_number: '0A1B2C3D400123E', manufacturer: 'GE Appliances',
        purchase_date: '2023-05-10', purchase_price: 1299.00, location: 'Kitchen',
        warranty_expiry: '2026-05-10', last_service_date: '2026-01-15', status: 'active',
        notes: 'Main kitchen refrigerator',
      })
      .select()
      .single();

    if (fridgeAppliance) {
      await supabase.from('appliance_tasks').insert({
        user_id: userId, property_id: propertyId, appliance_id: fridgeAppliance.id,
        task_name: 'Clean condenser coils', frequency: 'yearly',
        next_due_date: '2026-07-15', status: 'pending',
      });
    }
  }

  if (washerSub) {
    await supabase.from('appliances').insert({
      user_id: userId, property_id: propertyId, subcategory_id: washerSub.id,
      name: 'Samsung Front Load Washer', brand: 'Samsung', model_number: 'WF45R6100AW',
      serial_number: 'SN987654321', purchase_date: '2022-03-01', purchase_price: 899.00,
      location: 'Laundry Room', warranty_expiry: '2024-03-01',
      last_service_date: '2026-03-01', status: 'active',
    });
  }

  console.log('[seed] appliance backfill complete');
}

export async function seedDemoData(userId: string) {
  // Check if user already has data
  const { data: existing, error: existingError } = await supabase
    .from('properties')
    .select('id')
    .eq('user_id', userId)
    .limit(1);

  console.log('[seed] existing check:', JSON.stringify(existing), 'error:', JSON.stringify(existingError));

  if (existing && existing.length > 0) {
    console.log('[seed] property exists — checking backfills');
    await seedAppliancesIfMissing(userId, existing[0].id);
    await backfillDefaultCategories(existing[0].id);
    return;
  }

  // Insert property
  const { data: property, error: propError } = await supabase
    .from('properties')
    .insert({ user_id: userId, name: 'Broadlands Rental', address: '123 Main St', type: 'rental' })
    .select()
    .single();

  console.log('[seed] property insert:', JSON.stringify(property), 'error:', JSON.stringify(propError));

  if (!property) {
    console.log('[seed] FAILED — could not create property, stopping');
    return;
  }
  const pid = property.id;

  // 2. Create categories
  const { data: cats } = await supabase
    .from('categories')
    .insert(
      DEFAULT_CATEGORIES.map(c => ({ user_id: userId, property_id: pid, name: c.name, icon: c.icon, color: c.color }))
    )
    .select();

  if (!cats) return;
  const hvac = cats.find(c => c.name === 'HVAC');
  const appliances = cats.find(c => c.name === 'Appliances');
  const lawn = cats.find(c => c.name === 'Lawn / Garden');

  // 2b. Seed subcategories and appliances
  if (appliances) {
    const { data: subs } = await supabase
      .from('subcategories')
      .insert([
        { user_id: userId, property_id: pid, category_id: appliances.id, name: 'Refrigerator', icon: 'thermometer-outline', is_default: true },
        { user_id: userId, property_id: pid, category_id: appliances.id, name: 'Washer', icon: 'water-outline', is_default: true },
        { user_id: userId, property_id: pid, category_id: appliances.id, name: 'Dryer', icon: 'sunny-outline', is_default: true },
        { user_id: userId, property_id: pid, category_id: appliances.id, name: 'Dishwasher', icon: 'sparkles-outline', is_default: true },
      ])
      .select();

    console.log('[seed] subcategories:', subs?.length, 'error if any');

    if (subs && subs.length > 0) {
      const fridgeSub = subs.find(s => s.name === 'Refrigerator');
      const washerSub = subs.find(s => s.name === 'Washer');

      if (fridgeSub) {
        const { data: fridgeAppliance } = await supabase
          .from('appliances')
          .insert({
            user_id: userId,
            property_id: pid,
            subcategory_id: fridgeSub.id,
            name: 'GE French Door Fridge',
            brand: 'GE',
            model_number: 'PFE28KMKES',
            serial_number: '0A1B2C3D400123E',
            manufacturer: 'GE Appliances',
            purchase_date: '2023-05-10',
            purchase_price: 1299.00,
            location: 'Kitchen',
            warranty_expiry: '2026-05-10',
            last_service_date: '2026-01-15',
            status: 'active',
            notes: 'Main kitchen refrigerator',
          })
          .select()
          .single();

        console.log('[seed] fridge appliance:', fridgeAppliance?.id);

        if (fridgeAppliance) {
          await supabase.from('appliance_tasks').insert({
            user_id: userId,
            property_id: pid,
            appliance_id: fridgeAppliance.id,
            task_name: 'Clean condenser coils',
            frequency: 'yearly',
            next_due_date: '2026-07-15',
            status: 'pending',
          });
        }
      }

      if (washerSub) {
        await supabase
          .from('appliances')
          .insert({
            user_id: userId,
            property_id: pid,
            subcategory_id: washerSub.id,
            name: 'Samsung Front Load Washer',
            brand: 'Samsung',
            model_number: 'WF45R6100AW',
            serial_number: 'SN987654321',
            purchase_date: '2022-03-01',
            purchase_price: 899.00,
            location: 'Laundry Room',
            warranty_expiry: '2024-03-01',
            last_service_date: '2026-03-01',
            status: 'active',
          });
      }
    }
  }

  // 3. Create tasks
  if (hvac) {
    await supabase.from('tasks').insert([
      { user_id: userId, category_id: hvac.id, title: 'Master Suite Furnace', subtitle: 'Next service: April 25 (Warranty expires in 2 months)', due_date: '2026-04-25', status: 'due_soon' },
      { user_id: userId, category_id: hvac.id, title: 'HVAC Filter Change', subtitle: 'Filter change due', due_date: '2026-05-05', status: 'overdue' },
    ]);
  }

  if (appliances) {
    await supabase.from('tasks').insert([
      { user_id: userId, category_id: appliances.id, title: 'Filter Change', subtitle: 'Filter change due yesterday', due_date: '2026-04-21', status: 'overdue' },
      { user_id: userId, category_id: appliances.id, title: 'Dishwasher Inspection', subtitle: 'Annual check', due_date: '2026-05-10', status: 'pending' },
      { user_id: userId, category_id: appliances.id, title: 'Dryer Vent Clean', subtitle: 'Clean dryer vent', due_date: '2026-05-01', status: 'due_soon' },
      { user_id: userId, category_id: appliances.id, title: 'Refrigerator Coils', subtitle: 'Clean condenser coils', due_date: '2026-06-01', status: 'pending' },
    ]);
  }

  if (lawn) {
    await supabase.from('tasks').insert([
      { user_id: userId, category_id: lawn.id, title: 'Lawn Mowing', subtitle: 'Weekly mow', due_date: '2026-04-28', status: 'done' },
      { user_id: userId, category_id: lawn.id, title: 'Sprinkler Check', subtitle: 'Check all sprinkler heads', due_date: '2026-04-30', status: 'done' },
    ]);
  }

  // 4. Create reminders
  await supabase.from('reminders').insert([
    { user_id: userId, property_id: pid, title: 'Check Smoke Alarms', description: 'Annual test due', due_date: '2026-04-20', status: 'pending' },
    { user_id: userId, property_id: pid, title: 'Service Water Heater', description: 'Recurring', due_date: '2026-04-25', status: 'pending', recurrence: 'yearly' },
    { user_id: userId, property_id: pid, title: 'Clean Dryer Vent', description: '', due_date: '2026-05-01', status: 'pending' },
    { user_id: userId, property_id: pid, title: 'HVAC Filter Change', description: 'Filter change due', due_date: '2026-05-05', status: 'pending', recurrence: 'monthly' },
  ]);

  // 5. Create recurring bills
  await supabase.from('recurring_bills').insert([
    { user_id: userId, property_id: pid, name: 'Electricity (HOA)', last_paid_date: '2026-04-01', next_due_date: '2026-05-01', amount: 145.00, payment_method: 'credit_card' },
    { user_id: userId, property_id: pid, name: 'Gas (Dominion)', last_paid_date: '2026-04-05', next_due_date: '2026-05-05', amount: 68.00, payment_method: 'direct_debit' },
    { user_id: userId, property_id: pid, name: 'Water/Sewer (Broadlands)', last_paid_date: '2026-04-10', next_due_date: '2026-05-10', amount: 92.00, payment_method: 'direct_debit' },
    { user_id: userId, property_id: pid, name: 'Landscaping', last_paid_date: '2026-04-15', next_due_date: '2026-05-15', amount: 180.00, payment_method: 'debit_card' },
  ]);

  // 6. Create vendors
  const { data: vendors } = await supabase.from('vendors').insert([
    { user_id: userId, property_id: pid, name: 'Plumber', trade: 'Plumber', phone: '5551234567', category: 'home' },
    { user_id: userId, property_id: pid, name: 'Electrician', trade: 'Electrician', phone: '5559876543', category: 'home' },
  ]).select();

  // 7. Create repairs
  const plumber = vendors?.find(v => v.trade === 'Plumber');
  await supabase.from('repairs').insert([
    { user_id: userId, property_id: pid, title: 'HVAC Filter Change (x3)', date: '2026-03-01', vendor_name: 'Self-Done', vendor_type: 'self', cost: 30.00, status: 'done' },
    { user_id: userId, property_id: pid, title: 'Smoke Alarm Test', date: '2026-03-15', vendor_name: 'Self-Done', vendor_type: 'self', cost: 15.00, status: 'done' },
    { user_id: userId, property_id: pid, title: 'Deck Reseal', date: '2026-04-20', vendor_name: 'Vendor Directory', vendor_type: 'vendor', cost: 850.00, status: 'pending' },
    { user_id: userId, property_id: pid, title: 'Leaky Faucet Repair', date: '2026-05-01', vendor_name: 'Plumber', vendor_id: plumber?.id ?? null, vendor_type: 'contractor', cost: 120.00, status: 'pending' },
  ]);

  console.log('Demo data seeded successfully');
}
