import { neon } from '@neondatabase/serverless';

import { CatchWithRelations } from '@/types/CatchWithRelations';
import { Catch } from '@/types/Catch';
import { FishTaxon } from '@/types/FishTaxon';
import { CatchWithRelationsSearch } from '@/types/CatchWithRelations';
import { Point } from 'geojson';

export type Session = {
  user: {
    id: string
    name?: string | null
    email: string
    emailVerified: boolean
    image?: string | null
    createdAt: Date
    updatedAt: Date
  }
  session: {
    id: string
    userId: string
    expiresAt: Date
    ipAddress?: string | null
    userAgent?: string | null
    token: string
    createdAt: Date
    updatedAt: Date
  }
}

console.log(
  "DATABASE_URL configured:",
  Boolean(process.env.DATABASE_URL)
);

const sql = neon(process.env.DATABASE_URL!);

export async function getTestData() {
  const data = await sql`SELECT * FROM test_table;`;
  return data;
}

export async function checkIfUserExists(
  session: Session
) {
  const uid = session.user.id;
  const [row] = await sql`
    SELECT COUNT(*) AS exists_count
    FROM users
    WHERE user_id = ${uid};
  `
  return row.exists_count > 0;
}

export async function insertNewUser(
  session: Session, 
  username: string, 
  email: string,
) {
  const uid = session.user.id;
  const data = await sql`
    INSERT INTO users (user_id, username, email, role)
    VALUES (${uid}, ${username}, ${email}, 'angler')
    ON CONFLICT (user_id) DO NOTHING;
  `
  
  return data;
}

export async function insertUserSettings(
  session: Session
) {
  const uid = session.user.id;
  const data = await sql`
    INSERT INTO user_settings (user_id)
    VALUES (${uid})
    ON CONFLICT (user_id) DO NOTHING;
  `

  return data;
}

export async function deleteUser(session: Session) {
  const uid = session.user.id;
  const data = await sql`
    DELETE FROM users
    WHERE user_id = ${uid};    
  `
  
  return data;
}

export async function deleteUserSettings(session: Session) {
  const uid = session.user.id;
  const data = await sql`
    DELETE FROM user_settings
    WHERE user_id = ${uid}; 
  `

  return data;
}

export async function unlinkCatchesFromUser(session: Session) {
  const uid = session.user.id;
  const data = await sql`
    UPDATE catches
    SET user_id = NULL
    WHERE user_id = ${uid};
  `

  return data;
}


export async function getUserSettings(session: Session) {
  const uid = session.user.id;
  const data = await sql`SELECT * FROM user_settings WHERE user_id = ${uid}`;

  return data;
}

export async function getUserProfile(session: Session) {
  const uid = session.user.id;
  const data = await sql`SELECT display_name, username, email, description, role, created_at FROM users WHERE user_id = ${uid}`;

  return data;
}

export async function getOtherUserProfile(userId: string) {
  const data = await sql`SELECT display_name, role, created_at FROM users WHERE user_id = ${userId}`;

  return data;
}

export async function getMostRecentCatchForUser(session: Session) {
  const uid = session.user.id;
  const data = await sql`
    SELECT catch_id
    FROM catches
    WHERE user_id = ${uid}
    ORDER BY caught_at DESC
    LIMIT 1
  `;

  return data;
}

export async function getCatchesWithRelations(
  session: Session | null,
  user_loc: Point | null,
  params: CatchWithRelationsSearch,
  ownerOnly = false,
): Promise<CatchWithRelations[]> {
  let timeZone = 'America/Detroit';
  if (params.time_zone) {
    try {
      timeZone = new Intl.DateTimeFormat('en-US', { timeZone: params.time_zone }).resolvedOptions().timeZone;
    } catch {
      throw new Error('Unknown time zone.');
    }
  }
  const localTime = sql`date_trunc('minute', catches.caught_at AT TIME ZONE ${timeZone}::text)::time`;
  const catches = await sql`
    SELECT
      catches.catch_id, catches.user_id, catches.taxon_id, catches.weight_kg, catches.length_cm,
      catches.bait_or_lure, catches.caught_at, catches.created_at, catches.updated_at,
      NULL AS pos, NULL AS deleted_at, NULL AS notes
    FROM catches
    JOIN users ON catches.user_id = users.user_id
    JOIN fish_taxa ON catches.taxon_id = fish_taxa.taxon_id
    LEFT JOIN user_settings ON user_settings.user_id = users.user_id
    WHERE (to_jsonb(catches)->>'deleted_at') IS NULL
      AND (
        catches.user_id = ${session?.user.id ?? null}::uuid
        OR (NOT ${ownerOnly}::boolean AND user_settings.profile_visibility = 'public')
      )
      AND (
        ${params.searches}::text[] IS NULL
        OR EXISTS(
          SELECT 1
          FROM unnest(${params.searches}::text[]) AS term
          WHERE
            fish_taxa.common_name ILIKE '%' || term || '%'
            OR fish_taxa.scientific_name ILIKE '%' || term || '%'
            OR users.username ILIKE '%' || term || '%'
            OR users.display_name ILIKE '%' || term || '%'
        )
      ) AND (
        ${params.taxon_searches}::text[] IS NULL
        OR EXISTS (
          SELECT 1
          FROM unnest(${params.taxon_searches}::text[]) AS term
          WHERE
            fish_taxa.common_name ILIKE '%' || term || '%'
            OR fish_taxa.scientific_name ILIKE '%' || term || '%'
        )
      ) AND (
        ${params.user_searches}::text[] IS NULL
        OR EXISTS (
          SELECT 1
          FROM unnest(${params.user_searches}::text[]) AS term
          WHERE
            users.username ILIKE '%' || term || '%'
            OR users.display_name ILIKE '%' || term || '%'
        )
      ) AND (
        ${params.bait_lure_select}::text IS NULL
        OR (${params.bait_lure_select}::text = 'unknown' AND NULLIF(catches.bait_or_lure, '') IS NULL)
        OR catches.bait_or_lure = ${params.bait_lure_select}
      ) AND (
        ${user_loc == null
          ? sql`TRUE`
          : sql`catches.pos IS NOT NULL
          AND ST_DWithin(
            catches.pos,
            ST_SetSRID(
              ST_MakePoint(
                ${user_loc.coordinates[0]},
                ${user_loc.coordinates[1]}
              ),
              4326
            )::geography,
            15000
          )`
        }
      ) AND (
        ${params.taxon_id ?? null}::uuid IS NULL OR catches.taxon_id = ${params.taxon_id ?? null}::uuid
      ) AND (
        ${params.date_start ?? null}::date IS NULL
        OR catches.caught_at >= (${params.date_start ?? null}::date::timestamp AT TIME ZONE ${timeZone}::text)
      ) AND (
        ${params.date_select}::date IS NULL
        OR catches.caught_at < (${params.date_select}::date::timestamp AT TIME ZONE ${timeZone}::text)
      ) AND (
        CASE
          WHEN ${params.time_start_select}::time > ${params.time_end_select}::time THEN
            ${localTime} >= ${params.time_start_select}::time OR ${localTime} <= ${params.time_end_select}::time
          ELSE
            (${params.time_start_select}::time IS NULL OR ${localTime} >= ${params.time_start_select}::time)
            AND (${params.time_end_select}::time IS NULL OR ${localTime} <= ${params.time_end_select}::time)
        END
      )
    ORDER BY catches.caught_at DESC, catches.catch_id
    LIMIT 20
    OFFSET ${params.offset};
  `;

  const results: CatchWithRelations[] = [];

  for (const catchRecord of catches) {
    const [user] = await sql`
      SELECT user_id, username, display_name
      FROM users
      WHERE user_id = ${catchRecord.user_id};
    `;

    const [fishTaxon] = await sql`
      SELECT *
      FROM fish_taxa
      WHERE taxon_id = ${catchRecord.taxon_id};
    `;

    const imageKeys = await sql`
      SELECT s3_key
      FROM catch_images
      WHERE catch_id = ${catchRecord.catch_id}
      ORDER BY image_id;
    `;

    if (!user || !fishTaxon) continue;

    results.push({
      catchRecord: catchRecord as Catch,
      user: user as CatchWithRelations['user'],
      fishTaxon: fishTaxon as FishTaxon,
      imageKeys: imageKeys.map((image) => image.s3_key),
    });
  }

  return results;
}

export async function getCatchById(catchId: string, session: Session | null): Promise<CatchWithRelations | null> {
  const data = await sql`
    SELECT
      catches.catch_id, catches.user_id, catches.taxon_id, catches.weight_kg, catches.length_cm,
      catches.bait_or_lure, catches.caught_at, catches.created_at, catches.updated_at,
      NULL AS pos, NULL AS deleted_at, CASE WHEN catches.user_id = ${session?.user.id ?? null}::uuid THEN catches.notes END AS notes
    FROM catches
    LEFT JOIN user_settings ON user_settings.user_id = catches.user_id
    WHERE catches.catch_id = ${catchId}
      AND (to_jsonb(catches)->>'deleted_at') IS NULL
      AND (catches.user_id = ${session?.user.id ?? null}::uuid OR user_settings.profile_visibility = 'public');
  `;
  
  if (!data || data.length === 0) {
    return null;
  }

  const catchRecord = data[0];

  const [user] = await sql`
    SELECT user_id, username, display_name
    FROM users
    WHERE user_id = ${catchRecord.user_id};
  `;

  const [fishTaxon] = await sql`
    SELECT *
    FROM fish_taxa
    WHERE taxon_id = ${catchRecord.taxon_id};
  `;

  const imageKeys = await sql`
    SELECT s3_key
    FROM catch_images
    WHERE catch_id = ${catchRecord.catch_id}
    ORDER BY image_id;
  `;

  if (!user || !fishTaxon) {
    return null;
  }

  return {
    catchRecord: catchRecord as Catch,
    user: user as CatchWithRelations['user'],
    fishTaxon: fishTaxon as FishTaxon,
    imageKeys: imageKeys.map((image) => image.s3_key),
  };
}

export async function getTaxonById(taxonId: string): Promise<FishTaxon | null> {
  const data = await sql`
    SELECT *
    FROM fish_taxa
    WHERE taxon_id = ${taxonId};
  `;
  
  if (!data || data.length === 0) {
    return null;
  }

  return data[0] as FishTaxon;
}

export async function submitCatch(session: Session, submission: Catch,) {
  const data = await sql`
    INSERT INTO catches (
      catch_id,
      taxon_id,
      user_id,
      pos,
      length_cm,
      weight_kg,
      bait_or_lure,
      notes,
      caught_at,
      created_at,
      updated_at,
      deleted_at
    )
    VALUES (
      ${submission.catch_id},
      ${submission.taxon_id},
      ${session.user.id},
      ${submission.pos
        ? sql`ST_SetSRID(ST_GeomFromGeoJSON(${JSON.stringify(submission.pos)}), 4326)`
        : null
      },
      ${submission.length_cm},
      ${submission.weight_kg},
      ${submission.bait_or_lure},
      ${submission.notes},
      ${submission.caught_at},
      ${submission.created_at},
      ${submission.updated_at},
      ${submission.deleted_at}
    )
    RETURNING *;
  `

  return data[0];
}

export async function uploadTaxonImage(
  session: Session,
  taxonId: string,
  key: string,
  fileSize: number,
  width?: number,
  height?: number,
) {
  const uid = session.user.id;
  const data = await sql`
    INSERT INTO taxon_images (taxon_id, s3_key, width, height, file_size)
    SELECT ${taxonId}, ${key}, ${width ?? null}, ${height ?? null}, ${fileSize}
    WHERE EXISTS (
      SELECT 1
      FROM fish_taxa
      WHERE taxon_id = ${taxonId}
    ) AND EXISTS (
      SELECT 1
      FROM users
      WHERE user_id = ${uid}
      AND role = 'admin'
    )
    RETURNING image_id;
  `;

  return data;
}

export async function ownsCatch(session: Session, catchId: string) {
  const [row] = await sql`
    SELECT 1 FROM catches
    WHERE catch_id = ${catchId} AND user_id = ${session.user.id}
      AND (to_jsonb(catches)->>'deleted_at') IS NULL
  `;
  return Boolean(row);
}

export async function canReadCatchImage(session: Session | null, key: string, preview: boolean) {
  const [row] = await sql`
    SELECT 1 FROM catch_images
    JOIN catches ON catches.catch_id = catch_images.catch_id
    LEFT JOIN user_settings ON user_settings.user_id = catches.user_id
    WHERE catch_images.s3_key = ${key}
      AND (to_jsonb(catches)->>'deleted_at') IS NULL
      AND (catches.user_id = ${session?.user.id ?? null}::uuid OR
        (${preview}::boolean AND user_settings.profile_visibility = 'public'))
  `;
  return Boolean(row);
}

export async function uploadCatchImage(
  session: Session,
  catchId: string,
  key: string,
  fileSize: number,
  width?: number,
  height?: number,
) {
  const uid = session.user.id;
  const data = await sql`
    INSERT INTO catch_images (catch_id, s3_key, width, height, file_size)
    SELECT ${catchId}, ${key}, ${width ?? null}, ${height ?? null}, ${fileSize}
    WHERE EXISTS (
      SELECT 1
      FROM catches
      WHERE catch_id = ${catchId}
        AND user_id = ${uid}
        AND (to_jsonb(catches)->>'deleted_at') IS NULL
    )
    RETURNING image_id;
  `;
  
  if (!data || data.length === 0) {
    throw new Error("Unauthorized or invalid taxon ID.");
  }

  return data;
}

export async function getImageKeyForTaxon(
  taxonId: string,
  rank?: number
) {
  const data = await sql`
    SELECT s3_key, rank
    FROM taxon_images
    WHERE taxon_id = ${taxonId}
    AND (rank = ${rank} OR rank IS NULL);
  `;
  
  return data;
}

export async function getImageKeyForCatch(
  catchId: string,
  rank?: number
) {
  const data = await sql`
    SELECT s3_key, rank
    FROM catch_images
    WHERE catch_id = ${catchId}
    AND (rank = ${rank} OR rank IS NULL);
  `;
  
  return data;
}
