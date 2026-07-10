import { supabase } from './supabase';
import { backfillDefaultCategories, DEFAULT_CATEGORIES } from './propertySetup';

async function seedAssetsIfMissing(userId: string, propertyId: string) {
  const { data: existing } = await supabase
    .from('assets')
    .select('id')
    .eq('property_id', propertyId)
    .limit(1);

  if (existing && existing.length > 0) return;

  await supabase.from('assets').insert([
    { user_id: userId, property_id: propertyId, name: 'Central HVAC System', category: 'HVAC', icon: 'thermometer-outline', installed_year: 2018, expected_life_years: 15, warranty_expiry: '2028-06-01', notes: 'Main HVAC unit for entire house' },
    { user_id: userId, property_id: propertyId, name: 'Gas Furnace', category: 'HVAC', icon: 'thermometer-outline', installed_year: 2015, expected_life_years: 20 },
    { user_id: userId, property_id: propertyId, name: 'GE French Door Fridge', category: 'Appliances', icon: 'cube-outline', installed_year: 2023, expected_life_years: 13, warranty_expiry: '2026-05-10' },
    { user_id: userId, property_id: propertyId, name: 'Samsung Front Load Washer', category: 'Appliances', icon: 'water-outline', installed_year: 2022, expected_life_years: 10, warranty_expiry: '2024-03-01' },
    { user_id: userId, property_id: propertyId, name: 'Electric Dryer', category: 'Appliances', icon: 'sunny-outline', installed_year: 2022, expected_life_years: 13 },
    { user_id: userId, property_id: propertyId, name: 'Water Heater (50 gal)', category: 'Plumbing', icon: 'water-outline', installed_year: 2020, expected_life_years: 12, warranty_expiry: '2027-03-15', notes: '50-gallon gas water heater' },
    { user_id: userId, property_id: propertyId, name: 'Sump Pump', category: 'Plumbing', icon: 'water-outline', installed_year: 2019, expected_life_years: 10 },
    { user_id: userId, property_id: propertyId, name: 'Asphalt Shingle Roof', category: 'Roofing', icon: 'home-outline', installed_year: 2015, expected_life_years: 25, notes: '30-year architectural shingles' },
    { user_id: userId, property_id: propertyId, name: 'Main Electrical Panel', category: 'Electrical', icon: 'flash-outline', installed_year: 2010, expected_life_years: 25 },
    { user_id: userId, property_id: propertyId, name: 'Garage Door Opener', category: 'Exterior', icon: 'home-outline', installed_year: 2013, expected_life_years: 12, notes: 'Chain drive opener — past expected life' },
    { user_id: userId, property_id: propertyId, name: 'Security System Panel', category: 'Security', icon: 'shield-outline', installed_year: 2020, expected_life_years: 10, warranty_expiry: '2025-08-15' },
  ]);

  console.log('[seed] assets seeded');
}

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

async function seedVehiclesIfMissing(userId: string, propertyId: string) {
  const { data: existing } = await supabase
    .from('vehicles')
    .select('id')
    .eq('property_id', propertyId)
    .limit(1);

  if (existing && existing.length > 0) return;

  // Try full insert (post-migration columns); fall back to base columns if migration not yet run
  let ravInsert = await supabase
    .from('vehicles')
    .insert({
      user_id: userId, property_id: propertyId,
      make: 'Toyota', model: 'RAV4', year: 2022, trim: 'XLE Premium',
      color: 'Magnetic Gray', license_plate: 'ABC-1234',
      vin: '2T3RWRFV4NW123456', odometer: 28400, emoji: '🚙',
      state: 'VA', assigned_driver: 'Bela',
      warranty_expiry: '2029-06-01', warranty_mileage: 60000,
      notes: 'Primary family vehicle',
    })
    .select()
    .single();

  if (ravInsert.error) {
    ravInsert = await supabase
      .from('vehicles')
      .insert({ user_id: userId, property_id: propertyId, make: 'Toyota', model: 'RAV4', year: 2022, license_plate: 'ABC-1234', vin: '2T3RWRFV4NW123456' })
      .select()
      .single();
  }

  let civicInsert = await supabase
    .from('vehicles')
    .insert({
      user_id: userId, property_id: propertyId,
      make: 'Honda', model: 'Civic', year: 2018, trim: 'Sport',
      color: 'Rallye Red', license_plate: 'XYZ-5678',
      vin: '2HGFC2F81JH123456', odometer: 67200, emoji: '🚗',
      state: 'VA', assigned_driver: 'Spouse',
      warranty_expiry: '2023-06-01', warranty_mileage: 60000,
      notes: 'Daily commuter',
    })
    .select()
    .single();

  if (civicInsert.error) {
    civicInsert = await supabase
      .from('vehicles')
      .insert({ user_id: userId, property_id: propertyId, make: 'Honda', model: 'Civic', year: 2018, license_plate: 'XYZ-5678', vin: '2HGFC2F81JH123456' })
      .select()
      .single();
  }

  const ravVehicle = ravInsert.data;
  const civicVehicle = civicInsert.data;

  if (!ravVehicle || !civicVehicle) {
    console.log('[seed] vehicle insert failed — run lib/migration_vehicles.sql in Supabase first');
    return;
  }

  const ravId = ravVehicle.id;
  const civicId = civicVehicle.id;

  // ── RAV4 Insurance ────────────────────────────────────────────────────────
  await supabase.from('vehicle_insurance').insert({
    vehicle_id: ravId, user_id: userId, property_id: propertyId,
    provider: 'GEICO', policy_number: 'GIC-2024-RAV4-001',
    coverage_type: 'Full Coverage', monthly_cost: 128.00, annual_cost: 1536.00,
    deductible: 500.00, renewal_date: '2027-01-15',
  });

  // ── RAV4 Loan ─────────────────────────────────────────────────────────────
  await supabase.from('vehicle_loans').insert({
    vehicle_id: ravId, user_id: userId, property_id: propertyId,
    lender: 'Toyota Financial Services', loan_amount: 38000.00,
    apr: 3.9, term_months: 60, monthly_payment: 698.72,
    remaining_balance: 22400.00, payoff_date: '2027-09-01',
    account_number: 'TFS-7734221',
  });

  // ── RAV4 Registration ─────────────────────────────────────────────────────
  await supabase.from('vehicle_registrations').insert({
    vehicle_id: ravId, user_id: userId, property_id: propertyId,
    state: 'VA', plate_number: 'ABC-1234',
    expiry_date: '2026-08-31', fee: 85.00,
  });

  // ── RAV4 Tax ──────────────────────────────────────────────────────────────
  await supabase.from('vehicle_tax').insert({
    vehicle_id: ravId, user_id: userId, property_id: propertyId,
    jurisdiction: 'Loudoun County, VA', amount_due: 540.00,
    due_date: '2026-10-05', status: 'pending',
  });

  // ── RAV4 Service Intervals ────────────────────────────────────────────────
  await supabase.from('vehicle_service_intervals').insert([
    {
      vehicle_id: ravId, user_id: userId, property_id: propertyId,
      name: 'Oil Change', interval_miles: 5000, interval_months: 6,
      last_service_date: '2026-03-10', last_service_odometer: 26500,
      next_due_date: '2026-09-10', next_due_odometer: 31500,
    },
    {
      vehicle_id: ravId, user_id: userId, property_id: propertyId,
      name: 'Tire Rotation', interval_miles: 7500, interval_months: 6,
      last_service_date: '2026-01-20', last_service_odometer: 24000,
      next_due_date: '2026-07-20', next_due_odometer: 31500,
    },
    {
      vehicle_id: ravId, user_id: userId, property_id: propertyId,
      name: 'Brake Inspection', interval_miles: 20000, interval_months: 12,
      last_service_date: '2025-06-01', last_service_odometer: 16000,
      next_due_date: '2026-06-01', next_due_odometer: 36000,
    },
  ]);

  // ── RAV4 Service Logs ─────────────────────────────────────────────────────
  await supabase.from('vehicle_service_logs').insert([
    {
      vehicle_id: ravId, user_id: userId, property_id: propertyId,
      service_name: 'Oil Change + Filter', service_date: '2026-03-10',
      shop: 'Toyota of Ashburn', odometer: 26500, cost: 89.99, interval_type: 'Oil Change',
    },
    {
      vehicle_id: ravId, user_id: userId, property_id: propertyId,
      service_name: 'Tire Rotation', service_date: '2026-01-20',
      shop: 'Costco Tire Center', odometer: 24000, cost: 0, interval_type: 'Tire Rotation',
    },
    {
      vehicle_id: ravId, user_id: userId, property_id: propertyId,
      service_name: 'Multi-point Inspection', service_date: '2026-03-10',
      shop: 'Toyota of Ashburn', odometer: 26500, cost: 0,
    },
    {
      vehicle_id: ravId, user_id: userId, property_id: propertyId,
      service_name: 'Cabin Air Filter', service_date: '2025-11-05',
      shop: 'Self', odometer: 22000, cost: 18.00,
    },
  ]);

  // ── RAV4 Fuel Logs ────────────────────────────────────────────────────────
  await supabase.from('vehicle_fuel_logs').insert([
    { vehicle_id: ravId, user_id: userId, property_id: propertyId, fill_date: '2026-06-18', gallons: 12.8, cost: 46.72, odometer: 28400, mpg: 29.6 },
    { vehicle_id: ravId, user_id: userId, property_id: propertyId, fill_date: '2026-06-01', gallons: 13.2, cost: 47.19, odometer: 28020, mpg: 28.8 },
    { vehicle_id: ravId, user_id: userId, property_id: propertyId, fill_date: '2026-05-15', gallons: 11.9, cost: 43.84, odometer: 27640, mpg: 31.1 },
    { vehicle_id: ravId, user_id: userId, property_id: propertyId, fill_date: '2026-04-28', gallons: 14.1, cost: 52.74, odometer: 27270, mpg: 28.2 },
    { vehicle_id: ravId, user_id: userId, property_id: propertyId, fill_date: '2026-04-10', gallons: 12.5, cost: 45.88, odometer: 26874, mpg: 29.4 },
    { vehicle_id: ravId, user_id: userId, property_id: propertyId, fill_date: '2026-03-22', gallons: 13.6, cost: 50.32, odometer: 26502, mpg: 28.9 },
  ]);

  // ── RAV4 Inspection ───────────────────────────────────────────────────────
  await supabase.from('vehicle_inspections').insert({
    vehicle_id: ravId, user_id: userId, property_id: propertyId,
    inspection_type: 'Safety + Emissions', inspection_date: '2025-09-15',
    result: 'Pass', station: 'Safety Lane #3 — Ashburn', sticker_expiry: '2026-09-30', fee: 28.00,
  });

  // ── RAV4 Emergency Contacts ────────────────────────────────────────────────
  await supabase.from('vehicle_emergency_contacts').insert([
    { vehicle_id: ravId, user_id: userId, property_id: propertyId, name: 'GEICO Roadside Assist', phone: '18004242735', role: 'Roadside', sort_order: 1 },
    { vehicle_id: ravId, user_id: userId, property_id: propertyId, name: 'Toyota of Ashburn', phone: '7034297777', role: 'Dealership', sort_order: 2 },
    { vehicle_id: ravId, user_id: userId, property_id: propertyId, name: 'Bela (Driver)', phone: '5712223333', role: 'Primary Driver', sort_order: 3 },
  ]);

  // ── Civic Insurance ───────────────────────────────────────────────────────
  await supabase.from('vehicle_insurance').insert({
    vehicle_id: civicId, user_id: userId, property_id: propertyId,
    provider: 'State Farm', policy_number: 'SF-CIV-2024-002',
    coverage_type: 'Liability + Collision', monthly_cost: 94.00, annual_cost: 1128.00,
    deductible: 1000.00, renewal_date: '2026-12-01',
  });

  // ── Civic Registration ────────────────────────────────────────────────────
  await supabase.from('vehicle_registrations').insert({
    vehicle_id: civicId, user_id: userId, property_id: propertyId,
    state: 'VA', plate_number: 'XYZ-5678',
    expiry_date: '2026-07-15', fee: 68.00,
  });

  // ── Civic Tax ─────────────────────────────────────────────────────────────
  await supabase.from('vehicle_tax').insert({
    vehicle_id: civicId, user_id: userId, property_id: propertyId,
    jurisdiction: 'Loudoun County, VA', amount_due: 220.00,
    due_date: '2026-10-05', status: 'pending',
  });

  // ── Civic Service Intervals ────────────────────────────────────────────────
  await supabase.from('vehicle_service_intervals').insert([
    {
      vehicle_id: civicId, user_id: userId, property_id: propertyId,
      name: 'Oil Change', interval_miles: 5000, interval_months: 6,
      last_service_date: '2026-01-08', last_service_odometer: 65200,
      next_due_date: '2026-07-08', next_due_odometer: 70200,
    },
    {
      vehicle_id: civicId, user_id: userId, property_id: propertyId,
      name: 'Tire Rotation', interval_miles: 7500,
      last_service_date: '2026-01-08', last_service_odometer: 65200,
      next_due_date: '2026-07-08', next_due_odometer: 72700,
    },
  ]);

  // ── Civic Service Logs ────────────────────────────────────────────────────
  await supabase.from('vehicle_service_logs').insert([
    {
      vehicle_id: civicId, user_id: userId, property_id: propertyId,
      service_name: 'Oil Change', service_date: '2026-01-08',
      shop: 'Jiffy Lube', odometer: 65200, cost: 54.99, interval_type: 'Oil Change',
    },
    {
      vehicle_id: civicId, user_id: userId, property_id: propertyId,
      service_name: 'New Rear Brake Pads', service_date: '2025-10-15',
      shop: 'Midas', odometer: 62100, cost: 210.00,
    },
    {
      vehicle_id: civicId, user_id: userId, property_id: propertyId,
      service_name: 'Tire Rotation', service_date: '2026-01-08',
      shop: 'Jiffy Lube', odometer: 65200, cost: 0,
    },
  ]);

  // ── Civic Repairs ─────────────────────────────────────────────────────────
  await supabase.from('vehicle_repairs').insert([
    {
      vehicle_id: civicId, user_id: userId, property_id: propertyId,
      description: 'Rear Brake Pad Replacement', repair_type: 'Repair',
      repair_date: '2025-10-15', shop: 'Midas', odometer: 62100, cost: 210.00,
    },
    {
      vehicle_id: civicId, user_id: userId, property_id: propertyId,
      description: 'Windshield Wiper Blades', repair_type: 'Service',
      repair_date: '2026-03-05', shop: 'AutoZone', odometer: 66800, cost: 32.00,
    },
  ]);

  // ── Civic Fuel Logs ───────────────────────────────────────────────────────
  await supabase.from('vehicle_fuel_logs').insert([
    { vehicle_id: civicId, user_id: userId, property_id: propertyId, fill_date: '2026-06-20', gallons: 9.4, cost: 34.31, odometer: 67200, mpg: 34.5 },
    { vehicle_id: civicId, user_id: userId, property_id: propertyId, fill_date: '2026-06-05', gallons: 10.1, cost: 36.14, odometer: 66875, mpg: 33.2 },
    { vehicle_id: civicId, user_id: userId, property_id: propertyId, fill_date: '2026-05-20', gallons: 9.8, cost: 36.10, odometer: 66540, mpg: 34.1 },
    { vehicle_id: civicId, user_id: userId, property_id: propertyId, fill_date: '2026-05-05', gallons: 10.3, cost: 38.51, odometer: 66205, mpg: 32.8 },
  ]);

  // ── Civic Inspection ──────────────────────────────────────────────────────
  await supabase.from('vehicle_inspections').insert({
    vehicle_id: civicId, user_id: userId, property_id: propertyId,
    inspection_type: 'Safety', inspection_date: '2025-07-20',
    result: 'Pass', station: 'Joe\'s Auto — Leesburg', sticker_expiry: '2026-07-31', fee: 28.00,
  });

  // ── Civic Emergency Contacts ───────────────────────────────────────────────
  await supabase.from('vehicle_emergency_contacts').insert([
    { vehicle_id: civicId, user_id: userId, property_id: propertyId, name: 'State Farm Roadside', phone: '18007326424', role: 'Roadside', sort_order: 1 },
    { vehicle_id: civicId, user_id: userId, property_id: propertyId, name: 'Spouse (Driver)', phone: '5714445555', role: 'Primary Driver', sort_order: 2 },
  ]);

  console.log('[seed] vehicles seeded');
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
    await seedAssetsIfMissing(userId, existing[0].id);
    await seedVehiclesIfMissing(userId, existing[0].id);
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

  // 8. Seed assets
  await seedAssetsIfMissing(userId, pid);

  // 9. Seed vehicles
  await seedVehiclesIfMissing(userId, pid);

  console.log('Demo data seeded successfully');
}
