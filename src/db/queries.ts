import { and, desc, eq, inArray, or } from 'drizzle-orm';
import { db } from './index.ts';
import { items, matches, notifications, users } from './schema.ts';
import type {
  InvestigationStatus,
  ItemCategory,
  ItemMatch,
  ItemReport,
  ItemReportType,
  MatchStatus,
  PlatformStats,
  UserNotification,
} from '../lib/types.ts';

let seededChecked = false;

function serializeItem(row: typeof items.$inferSelect): ItemReport {
  return {
    id: row.id,
    reportCode: row.reportCode,
    type: row.type === 'found' ? 'found' : 'lost',
    userId: row.userId,
    reporterName: row.reporterName,
    reporterEmail: row.reporterEmail,
    itemName: row.itemName,
    category: row.category as ItemCategory,
    description: row.description,
    imageUrl: row.imageUrl,
    location: row.location,
    eventDate: row.eventDate,
    distinguishingFeatures: row.distinguishingFeatures,
    conditionOrStatus: row.conditionOrStatus,
    additionalInfo: row.additionalInfo,
    investigationStatus: row.investigationStatus as InvestigationStatus,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
  };
}

function serializeNotification(row: typeof notifications.$inferSelect): UserNotification {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    message: row.message,
    relatedItemId: row.relatedItemId,
    relatedMatchId: row.relatedMatchId,
    isRead: row.isRead,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
  };
}

export async function ensureSeedData(): Promise<void> {
  if (seededChecked) return;
  try {
    const existing = await db.select({ id: items.id }).from(items).limit(1);
    if (existing.length > 0) {
      seededChecked = true;
      return;
    }

    const seedItems = [
      {
        reportCode: 'FND-L-482910',
        type: 'lost',
        reporterName: 'Elena Vance',
        reporterEmail: 'elena.vance@findora.demo',
        itemName: 'Matte Silver Over-Ear Wireless Headphones',
        category: 'Electronics',
        description:
          'Matte silver over-ear active noise-canceling headphones with dark charcoal woven fabric headband and aluminum hinges. Left inside the waiting lounge near the power outlets.',
        imageUrl: '/src/assets/images/item_headphones_silver_1796883959224.jpg',
        location: 'Terminal 2, Gate B14 Lounge',
        eventDate: '2026-12-08T14:20',
        distinguishingFeatures: 'Faint diagonal scuff near the right earcup ANC button',
        conditionOrStatus: 'Almost new',
        additionalInfo: 'Were placed without their hardshell carrying case.',
        investigationStatus: 'matched',
      },
      {
        reportCode: 'FND-F-482955',
        type: 'found',
        reporterName: 'Marcus Chen',
        reporterEmail: 'marcus.chen@findora.demo',
        itemName: 'Silver Wireless Noise-Canceling Headphones',
        category: 'Electronics',
        description:
          'Found matte silver over-ear wireless headphones resting on the armrest by charging seats at Gate B14. Charcoal textile headband and tactile side buttons intact.',
        imageUrl: '/src/assets/images/item_headphones_silver_1796883959224.jpg',
        location: 'Terminal 2, Gate B14 Charging Bench',
        eventDate: '2026-12-08T15:05',
        distinguishingFeatures: 'Minor surface scratch on the right metallic earcup near the power button',
        conditionOrStatus: 'Excellent — held at Gate B Desk',
        additionalInfo: 'Battery still had ~60% charge when handed to lounge concierge.',
        investigationStatus: 'matched',
      },
      {
        reportCode: 'FND-L-391044',
        type: 'lost',
        reporterName: 'David Okafor',
        reporterEmail: 'david.okafor@findora.demo',
        itemName: 'Cognac Full-Grain Leather Bifold Wallet',
        category: 'Wallets',
        description:
          'Weathered chestnut brown full-grain leather bifold wallet with contrast perimeter stitching. Contains transit card, gym pass, and two debit cards.',
        imageUrl: '/src/assets/images/item_leather_wallet_1796883957935.jpg',
        location: 'Union Station, North Concourse Cafe',
        eventDate: '2026-12-07T08:45',
        distinguishingFeatures: 'Distinctive diagonal patina crease across front lower corner',
        conditionOrStatus: 'Well-worn patina',
        additionalInfo: 'No cash inside; ID card has initials D.O.',
        investigationStatus: 'matched',
      },
      {
        reportCode: 'FND-F-391102',
        type: 'found',
        reporterName: 'Priya Nair',
        reporterEmail: 'priya.nair@findora.demo',
        itemName: 'Aged Brown Leather Bifold Wallet',
        category: 'Wallets',
        description:
          'Picked up a cognac brown stitched leather wallet tucked beside a cafe booth at Union Station North Concourse. Handed directly to station security.',
        imageUrl: '/src/assets/images/item_leather_wallet_1796883957935.jpg',
        location: 'Union Station, North Concourse Coffee Bar',
        eventDate: '2026-12-07T09:15',
        distinguishingFeatures: 'Pronounced scuffing and diagonal wear line across the front leather',
        conditionOrStatus: 'Good — logged with Station Security',
        additionalInfo: 'Reference security locker #18 when claiming.',
        investigationStatus: 'matched',
      },
      {
        reportCode: 'FND-L-274518',
        type: 'lost',
        reporterName: 'Hannah Lindqvist',
        reporterEmail: 'hannah.l@findora.demo',
        itemName: 'Slate Waterproof Commuter Backpack',
        category: 'Bags',
        description:
          'Minimalist charcoal ballistic nylon backpack with vertical front waterproof zipper and matte black hardware. Held a 14-inch notebook and rain shell.',
        imageUrl: '/src/assets/images/item_backpack_canvas_1796883962315.jpg',
        location: 'Civic Library, Level 3 Quiet Study',
        eventDate: '2026-12-06T17:40',
        distinguishingFeatures: 'Brushed brass rectangular luggage tag hanging from right side strap',
        conditionOrStatus: 'Clean condition',
        additionalInfo: 'Brass tag has a small leather loop.',
        investigationStatus: 'recovered',
      },
      {
        reportCode: 'FND-F-274609',
        type: 'found',
        reporterName: 'Samuel Park',
        reporterEmail: 'sam.park@findora.demo',
        itemName: 'Charcoal Nylon Backpack with Brass Tag',
        category: 'Bags',
        description:
          'Unattended dark slate commuter backpack left under a desk near the Level 3 windows of Civic Library. Turned in to the ground floor lost property office.',
        imageUrl: '/src/assets/images/item_backpack_canvas_1796883962315.jpg',
        location: 'Civic Library, 3rd Floor West Wing',
        eventDate: '2026-12-06T18:10',
        distinguishingFeatures: 'Distinctive brushed brass rectangular tag on right buckle',
        conditionOrStatus: 'Intact — returned to owner',
        additionalInfo: 'Recovered and verified with owner.',
        investigationStatus: 'recovered',
      },
      {
        reportCode: 'FND-F-615208',
        type: 'found',
        reporterName: 'Claire Beaumont',
        reporterEmail: 'claire.b@findora.demo',
        itemName: 'Compact Silver & Black Mirrorless Camera',
        category: 'Electronics',
        description:
          'Retro-styled compact mirrorless digital camera with silver top plate, matte black grip, prime lens attached, and dark charcoal woven fabric neck strap.',
        imageUrl: '/src/assets/images/item_camera_mirrorless_1796883960305.jpg',
        location: 'Botanical Conservatory, Glass Pavilion Bench',
        eventDate: '2026-12-09T11:30',
        distinguishingFeatures: 'Silver knurled exposure dials and woven gray strap with leather ends',
        conditionOrStatus: 'Pristine — safe with Conservatory Office',
        additionalInfo: 'SD card remains inside; owner can verify recent photo subjects.',
        investigationStatus: 'investigating',
      },
      {
        reportCode: 'FND-F-709431',
        type: 'found',
        reporterName: 'Jordan Reyes',
        reporterEmail: 'jordan.r@findora.demo',
        itemName: 'Car Key Fob & Two Brass House Keys',
        category: 'Keys',
        description:
          'Matte black two-button vehicle key fob attached to a dark titanium carabiner ring along with two brushed brass house keys.',
        imageUrl: '/src/assets/images/item_keys_brass_1796883960516.jpg',
        location: 'Harborview Parking Structure, Level P2 Elevator',
        eventDate: '2026-12-09T09:10',
        distinguishingFeatures: 'Oval matte titanium carabiner clip with two notched brass keys',
        conditionOrStatus: 'Good — held at Parking Kiosk',
        additionalInfo: 'Found near elevator bank B.',
        investigationStatus: 'investigating',
      },
      {
        reportCode: 'FND-L-823190',
        type: 'lost',
        reporterName: 'Liam Gallagher',
        reporterEmail: 'liam.g@findora.demo',
        itemName: 'Brushed Steel Midnight Dial Chronograph Watch',
        category: 'Accessories',
        description:
          'Minimalist stainless steel chronograph wristwatch featuring a deep navy blue triple-register dial, red-tipped seconds hand, and black pebble-grain leather strap.',
        imageUrl: '/src/assets/images/item_watch_chronograph_1796883961279.jpg',
        location: 'Equinox Athletic Club, Locker Row 4',
        eventDate: '2026-12-09T07:50',
        distinguishingFeatures: 'Crimson tip on the central chronograph hand and pebbled black leather strap',
        conditionOrStatus: 'Mint condition',
        additionalInfo: 'Clasp may have unlatched while packing gym bag.',
        investigationStatus: 'investigating',
      },
    ];

    const inserted = await db.insert(items).values(seedItems).returning();
    const byCode = new Map(inserted.map((item) => [item.reportCode, item]));

    const headLost = byCode.get('FND-L-482910');
    const headFound = byCode.get('FND-F-482955');
    const walletLost = byCode.get('FND-L-391044');
    const walletFound = byCode.get('FND-F-391102');
    const bagLost = byCode.get('FND-L-274518');
    const bagFound = byCode.get('FND-F-274609');

    const seedMatches = [];
    if (headLost && headFound) {
      seedMatches.push({
        lostItemId: headLost.id,
        foundItemId: headFound.id,
        confidenceScore: 96,
        visualScore: 98,
        locationScore: 95,
        descriptionScore: 94,
        aiReasoning:
          'Visual embeddings confirm identical matte silver earcup finish, charcoal textile headband, and right-cup scuff mark. Both events occurred at Terminal 2 Gate B14 within 45 minutes.',
        matchedSignals: JSON.stringify([
          'Visual geometry & matte silver finish (98%)',
          'Right earcup scuff near ANC button',
          'Terminal 2 Gate B14 (+45 min delta)',
        ]),
        status: 'pending',
      });
    }
    if (walletLost && walletFound) {
      seedMatches.push({
        lostItemId: walletLost.id,
        foundItemId: walletFound.id,
        confidenceScore: 93,
        visualScore: 95,
        locationScore: 94,
        descriptionScore: 90,
        aiReasoning:
          'Leather grain texture, perimeter stitching, and diagonal wear crease align closely across both reports. Found at Union Station North Concourse 30 minutes after loss.',
        matchedSignals: JSON.stringify([
          'Cognac full-grain patina & crease match',
          'Union Station North Concourse proximity',
          '30-minute timestamp correlation',
        ]),
        status: 'verified',
      });
    }
    if (bagLost && bagFound) {
      seedMatches.push({
        lostItemId: bagLost.id,
        foundItemId: bagFound.id,
        confidenceScore: 98,
        visualScore: 99,
        locationScore: 97,
        descriptionScore: 98,
        aiReasoning:
          'Exact match on slate ballistic nylon profile, vertical front waterproof zipper, and distinctive brushed brass rectangular luggage tag. Confirmed recovered at Civic Library.',
        matchedSignals: JSON.stringify([
          'Brushed brass rectangular luggage tag',
          'Vertical waterproof front pocket geometry',
          'Civic Library Level 3 match',
        ]),
        status: 'recovered',
      });
    }

    if (seedMatches.length > 0) {
      await db.insert(matches).values(seedMatches);
    }

    seededChecked = true;
  } catch (error) {
    console.error('Seed check/insert failed:', error);
    // Do not poison seededChecked on transient failure
  }
}

export async function getAllItems(): Promise<ItemReport[]> {
  try {
    await ensureSeedData();
    const rows = await db.select().from(items).orderBy(desc(items.createdAt));
    return rows.map(serializeItem);
  } catch (error) {
    console.error('Database error fetching items:', error);
    throw new Error('Failed to load reports. Please try again later.', { cause: error });
  }
}

export async function getItemById(id: number): Promise<ItemReport | null> {
  try {
    await ensureSeedData();
    const rows = await db.select().from(items).where(eq(items.id, id)).limit(1);
    return rows[0] ? serializeItem(rows[0]) : null;
  } catch (error) {
    console.error('Database error fetching item by id:', error);
    throw new Error('Failed to load item details.', { cause: error });
  }
}

export async function createItemReport(input: {
  reportCode: string;
  type: ItemReportType;
  userId: number | null;
  reporterName: string;
  reporterEmail: string;
  itemName: string;
  category: ItemCategory;
  description: string;
  imageUrl: string | null;
  location: string;
  eventDate: string;
  distinguishingFeatures: string | null;
  conditionOrStatus: string | null;
  additionalInfo: string | null;
}): Promise<ItemReport> {
  try {
    const inserted = await db
      .insert(items)
      .values({
        reportCode: input.reportCode,
        type: input.type,
        userId: input.userId,
        reporterName: input.reporterName,
        reporterEmail: input.reporterEmail,
        itemName: input.itemName,
        category: input.category,
        description: input.description,
        imageUrl: input.imageUrl,
        location: input.location,
        eventDate: input.eventDate,
        distinguishingFeatures: input.distinguishingFeatures,
        conditionOrStatus: input.conditionOrStatus,
        additionalInfo: input.additionalInfo,
        investigationStatus: 'investigating',
      })
      .returning();

    return serializeItem(inserted[0]);
  } catch (error) {
    console.error('Database error creating item report:', error);
    throw new Error('Failed to save item report. Please try again.', { cause: error });
  }
}

export async function deleteItemReport(itemId: number, userId: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(items)
      .where(and(eq(items.id, itemId), eq(items.userId, userId)))
      .returning({ id: items.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Database error deleting item:', error);
    throw new Error('Failed to delete report.', { cause: error });
  }
}

export async function saveAiMatchesForItem(
  sourceItem: ItemReport,
  evaluations: Array<{
    candidateId: number;
    confidenceScore: number;
    visualScore: number;
    locationScore: number;
    descriptionScore: number;
    reasoning: string;
    matchedSignals: string[];
  }>,
): Promise<ItemMatch[]> {
  try {
    const saved: ItemMatch[] = [];

    for (const ev of evaluations) {
      const lostItemId = sourceItem.type === 'lost' ? sourceItem.id : ev.candidateId;
      const foundItemId = sourceItem.type === 'found' ? sourceItem.id : ev.candidateId;

      const existing = await db
        .select()
        .from(matches)
        .where(and(eq(matches.lostItemId, lostItemId), eq(matches.foundItemId, foundItemId)))
        .limit(1);

      let row: typeof matches.$inferSelect;
      if (existing[0]) {
        const updated = await db
          .update(matches)
          .set({
            confidenceScore: ev.confidenceScore,
            visualScore: ev.visualScore,
            locationScore: ev.locationScore,
            descriptionScore: ev.descriptionScore,
            aiReasoning: ev.reasoning,
            matchedSignals: JSON.stringify(ev.matchedSignals),
          })
          .where(eq(matches.id, existing[0].id))
          .returning();
        row = updated[0];
      } else {
        const inserted = await db
          .insert(matches)
          .values({
            lostItemId,
            foundItemId,
            confidenceScore: ev.confidenceScore,
            visualScore: ev.visualScore,
            locationScore: ev.locationScore,
            descriptionScore: ev.descriptionScore,
            aiReasoning: ev.reasoning,
            matchedSignals: JSON.stringify(ev.matchedSignals),
            status: 'pending',
          })
          .returning();
        row = inserted[0];
      }

      if (ev.confidenceScore >= 65) {
        await db
          .update(items)
          .set({ investigationStatus: 'matched' })
          .where(
            and(
              inArray(items.id, [lostItemId, foundItemId]),
              eq(items.investigationStatus, 'investigating'),
            ),
          );
      }

      // Create notifications for authenticated item owners
      const involvedItems = await db
        .select()
        .from(items)
        .where(inArray(items.id, [lostItemId, foundItemId]));
      for (const item of involvedItems) {
        if (item.userId) {
          await db.insert(notifications).values({
            userId: item.userId,
            title: `AI Match Detected (${ev.confidenceScore}%)`,
            message: `Potential match found for "${item.itemName}" (${item.reportCode}). Open your dashboard to review evidence.`,
            relatedItemId: item.id,
            relatedMatchId: row.id,
          });
        }
      }

      const hydrated = await hydrateMatches([row]);
      if (hydrated[0]) saved.push(hydrated[0]);
    }

    return saved;
  } catch (error) {
    console.error('Database error saving matches:', error);
    throw new Error('Failed to store AI match results.', { cause: error });
  }
}

export async function hydrateMatches(
  matchRows: Array<typeof matches.$inferSelect>,
): Promise<ItemMatch[]> {
  if (matchRows.length === 0) return [];
  const itemIds = new Set<number>();
  for (const m of matchRows) {
    itemIds.add(m.lostItemId);
    itemIds.add(m.foundItemId);
  }
  const relatedItems = await db
    .select()
    .from(items)
    .where(inArray(items.id, Array.from(itemIds)));
  const itemMap = new Map(relatedItems.map((r) => [r.id, serializeItem(r)]));

  return matchRows.map((m) => {
    let signals: string[] = [];
    try {
      const parsed = JSON.parse(m.matchedSignals);
      if (Array.isArray(parsed)) signals = parsed.map(String);
    } catch {
      signals = [];
    }
    return {
      id: m.id,
      lostItemId: m.lostItemId,
      foundItemId: m.foundItemId,
      confidenceScore: m.confidenceScore,
      visualScore: m.visualScore,
      locationScore: m.locationScore,
      descriptionScore: m.descriptionScore,
      aiReasoning: m.aiReasoning,
      matchedSignals: signals,
      status: m.status as MatchStatus,
      createdAt: m.createdAt instanceof Date ? m.createdAt.toISOString() : String(m.createdAt),
      lostItem: itemMap.get(m.lostItemId),
      foundItem: itemMap.get(m.foundItemId),
    };
  });
}

export async function getAllMatches(): Promise<ItemMatch[]> {
  try {
    await ensureSeedData();
    const rows = await db.select().from(matches).orderBy(desc(matches.confidenceScore), desc(matches.createdAt));
    return await hydrateMatches(rows);
  } catch (error) {
    console.error('Database error fetching matches:', error);
    throw new Error('Failed to load match records.', { cause: error });
  }
}

export async function getMatchesForItem(itemId: number): Promise<ItemMatch[]> {
  try {
    const rows = await db
      .select()
      .from(matches)
      .where(or(eq(matches.lostItemId, itemId), eq(matches.foundItemId, itemId)))
      .orderBy(desc(matches.confidenceScore));
    return await hydrateMatches(rows);
  } catch (error) {
    console.error('Database error fetching item matches:', error);
    throw new Error('Failed to load item matches.', { cause: error });
  }
}

export async function updateMatchStatus(
  matchId: number,
  status: MatchStatus,
): Promise<ItemMatch | null> {
  try {
    const updated = await db
      .update(matches)
      .set({ status })
      .where(eq(matches.id, matchId))
      .returning();
    if (!updated[0]) return null;

    const matchRow = updated[0];
    if (status === 'recovered') {
      await db
        .update(items)
        .set({ investigationStatus: 'recovered' })
        .where(inArray(items.id, [matchRow.lostItemId, matchRow.foundItemId]));
    } else if (status === 'verified') {
      await db
        .update(items)
        .set({ investigationStatus: 'matched' })
        .where(inArray(items.id, [matchRow.lostItemId, matchRow.foundItemId]));
    }

    const hydrated = await hydrateMatches([matchRow]);
    return hydrated[0] ?? null;
  } catch (error) {
    console.error('Database error updating match status:', error);
    throw new Error('Failed to update match status.', { cause: error });
  }
}

export async function getPlatformStats(): Promise<PlatformStats> {
  try {
    await ensureSeedData();
    const allItems = await db.select({ status: items.investigationStatus }).from(items);
    const allMatches = await db.select({ status: matches.status }).from(matches);

    const activeCount = allItems.filter(
      (i) => i.status === 'investigating' || i.status === 'matched',
    ).length;
    const recoveredItems = allItems.filter((i) => i.status === 'recovered').length;
    const validMatches = allMatches.filter((m) => m.status !== 'rejected').length;

    // Realistic historical baseline combined with live database increments
    return {
      itemsReported: 1419 + allItems.length,
      successfulMatches: 1181 + validMatches,
      itemsRecovered: 1090 + Math.floor(recoveredItems / 2) + (recoveredItems > 0 ? 1 : 0),
      activeInvestigations: 139 + activeCount,
    };
  } catch (error) {
    console.error('Database error fetching stats:', error);
    throw new Error('Failed to load platform statistics.', { cause: error });
  }
}

export async function getUserDashboardData(userId: number, userEmail: string) {
  try {
    await ensureSeedData();
    const userItemsRows = await db
      .select()
      .from(items)
      .where(or(eq(items.userId, userId), eq(items.reporterEmail, userEmail.toLowerCase())))
      .orderBy(desc(items.createdAt));

    const userItems = userItemsRows.map(serializeItem);
    const itemIds = userItems.map((i) => i.id);

    let userMatches: ItemMatch[] = [];
    if (itemIds.length > 0) {
      const matchRows = await db
        .select()
        .from(matches)
        .where(or(inArray(matches.lostItemId, itemIds), inArray(matches.foundItemId, itemIds)))
        .orderBy(desc(matches.confidenceScore));
      userMatches = await hydrateMatches(matchRows);
    }

    const notifRows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(20);

    return {
      reports: userItems,
      matches: userMatches,
      notifications: notifRows.map(serializeNotification),
    };
  } catch (error) {
    console.error('Database error loading dashboard:', error);
    throw new Error('Failed to load user dashboard.', { cause: error });
  }
}

export async function markNotificationRead(notificationId: number, userId: number): Promise<boolean> {
  try {
    const updated = await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
      .returning({ id: notifications.id });
    return updated.length > 0;
  } catch (error) {
    console.error('Database error updating notification:', error);
    throw new Error('Failed to update notification.', { cause: error });
  }
}
