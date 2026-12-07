import { neon } from '@neondatabase/serverless';

import type { CatchWithRelations, CatchWithRelationsSearch } from '@/types/CatchWithRelations';
import type { Catch, CatchSubmission } from '@/types/Catch';
import type { Point } from 'geojson';
import { FishTaxon } from '@/types/FishTaxon';
import { User } from '@/types/User';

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

export async function provisionUser(session: Session) {
  const uid = session.user.id;
  const username = (session.user.name?.trim() || session.user.email.split('@')[0] || 'angler').slice(0, 50);

  await sql.transaction([
    sql`
      INSERT INTO users (user_id, username, email, role)
      VALUES (${uid}, ${username}, ${session.user.email}, 'angler')
      ON CONFLICT DO NOTHING
    `,
    sql`
      INSERT INTO users (user_id, username, email, role)
      VALUES (${uid}, ${`angler-${uid}`}, ${session.user.email}, 'angler')
      ON CONFLICT (user_id) DO NOTHING
    `,
    sql`
      INSERT INTO user_settings (user_id)
      VALUES (${uid})
      ON CONFLICT (user_id) DO NOTHING
    `,
  ]);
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

export async function saveUserSettings(
  session: Session,
  settings: {
    profile_visibility: string
    notifications_enabled: boolean
    preferred_length_unit: string
    preferred_weight_unit: string
  },
) {
  const uid = session.user.id;
  const data = await sql`
    UPDATE user_settings
    SET profile_visibility = ${settings.profile_visibility},
        notifications_enabled = ${settings.notifications_enabled},
        preferred_length_unit = ${settings.preferred_length_unit},
        preferred_weight_unit = ${settings.preferred_weight_unit}
    WHERE user_id = ${uid};
  `

  return data;
}

export async function getUserProfile(session: Session) {
  const [row] = await sql`
    SELECT display_name, username, email, to_jsonb(users)->>'description' AS description,
      to_jsonb(users)->>'profile_location' AS profile_location,
      to_jsonb(users)->>'profile_image_key' AS profile_image_key,
      to_jsonb(users) ? 'profile_location' AS location_supported,
      to_jsonb(users) ? 'profile_image_key' AS photo_supported
    FROM users WHERE user_id = ${session.user.id}
  `;
  return row;
}

export async function saveUserProfile(session: Session, description: string, location: string | null) {
  if (location === null) {
    await sql`UPDATE users SET description = ${description}, updated_at = NOW() WHERE user_id = ${session.user.id}`;
    return;
  }
  await sql`UPDATE users SET description = ${description}, profile_location = NULLIF(${location}, ''), updated_at = NOW()
    WHERE user_id = ${session.user.id}`;
}

export async function saveProfileImage(session: Session, key: string) {
  await sql`UPDATE users SET profile_image_key = ${key}, updated_at = NOW() WHERE user_id = ${session.user.id}`;
}

export async function getTaxonDetails(id: string) {
  const [row] = await sql`
    SELECT common_name, scientific_name, description, (
      SELECT s3_key FROM taxon_images WHERE taxon_id = fish_taxa.taxon_id ORDER BY rank NULLS LAST, image_id LIMIT 1
    ) AS preview_key
    FROM fish_taxa WHERE taxon_id = ${id}
    AND regexp_replace(lower(scientific_name), '[^a-z0-9]', '', 'g') <> 'deletedfish'
    AND regexp_replace(lower(common_name), '[^a-z0-9]', '', 'g') <> 'deletedfish'
  `;
  return row;
}

export async function isAdmin(session: Session) {
  const [row] = await sql`SELECT 1 FROM users WHERE user_id = ${session.user.id} AND role = 'admin'`;
  return Boolean(row);
}

export async function getCatchDetails(session: Session | null, catchId: string) {
  const uid = session?.user.id ?? null;
  const [row] = await sql`
    SELECT catches.caught_at, catches.length_cm, catches.weight_kg, catches.bait_or_lure,
      CASE WHEN catches.user_id = ${uid}::uuid THEN catches.notes END AS notes,
      COALESCE(catches.user_id = ${uid}::uuid, false) AS is_owner,
      fish_taxa.taxon_id, fish_taxa.common_name, fish_taxa.scientific_name,
      COALESCE((
        SELECT jsonb_agg(s3_key ORDER BY rank NULLS LAST, image_id)
        FROM catch_images WHERE catch_id = catches.catch_id
      ), '[]'::jsonb) AS photo_keys
    FROM catches
    JOIN fish_taxa USING (taxon_id)
    LEFT JOIN user_settings USING (user_id)
    WHERE catches.catch_id = ${catchId}
      AND (to_jsonb(catches)->>'deleted_at') IS NULL
      AND regexp_replace(lower(fish_taxa.scientific_name), '[^a-z0-9]', '', 'g') <> 'deletedfish'
      AND regexp_replace(lower(fish_taxa.common_name), '[^a-z0-9]', '', 'g') <> 'deletedfish'
      AND (catches.user_id = ${uid}::uuid OR user_settings.profile_visibility = 'public')
  `;
  return row;
}

export async function getCatchesWithRelations(
  session: Session | null,
  user_loc: Point | null,
  params: CatchWithRelationsSearch,
  feed: 'User' | 'Local' | 'Global' = 'User',
): Promise<CatchWithRelations[]> {
  if ((feed === 'User' && !session) || (feed === 'Local' && !user_loc)) return [];
  const uid = session?.user.id ?? null;
  const catches = await sql`
    SELECT jsonb_build_object(
      'catch_id', catches.catch_id,
      'caught_at', catches.caught_at,
      'length_cm', catches.length_cm,
      'weight_kg', catches.weight_kg
    ) AS "catchRecord",
    jsonb_build_object('username', users.username, 'display_name', users.display_name) AS "user",
    to_jsonb(fish_taxa) AS "fishTaxon",
    (
      SELECT s3_key FROM catch_images
      WHERE catch_id = catches.catch_id
      ORDER BY rank NULLS LAST, image_id
      LIMIT 1
    ) AS "previewKey",
    (SELECT s3_key FROM taxon_images WHERE taxon_id = fish_taxa.taxon_id ORDER BY rank NULLS LAST, image_id LIMIT 1) AS "speciesPreviewKey"
    FROM catches
    JOIN users ON catches.user_id = users.user_id
    JOIN fish_taxa ON catches.taxon_id = fish_taxa.taxon_id
    LEFT JOIN user_settings ON user_settings.user_id = users.user_id
    WHERE (to_jsonb(catches)->>'deleted_at') IS NULL
      AND regexp_replace(lower(fish_taxa.scientific_name), '[^a-z0-9]', '', 'g') <> 'deletedfish'
      AND regexp_replace(lower(fish_taxa.common_name), '[^a-z0-9]', '', 'g') <> 'deletedfish'
      AND ${feed === 'User' ? sql`users.user_id = ${uid}::uuid` : sql`user_settings.profile_visibility = 'public'`}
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
        OR catches.bait_or_lure = ${params.bait_lure_select}
      ) AND (
        ${user_loc == null
          ? sql`TRUE`
          : sql`catches.pos IS NOT NULL
          AND ST_DWithin(
            ST_SnapToGrid(catches.pos::geometry, 0.1)::geography,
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
        (${params.taxon_id ?? null}::uuid IS NULL OR fish_taxa.taxon_id = ${params.taxon_id ?? null}::uuid)
      ) AND (
        ${params.date_start ?? null}::date IS NULL
        OR catches.caught_at >= (${params.date_start ?? null}::date::timestamp AT TIME ZONE 'America/Detroit')
      ) AND (
        ${params.date_select}::date IS NULL
        OR catches.caught_at < (${params.date_select}::date::timestamp AT TIME ZONE 'America/Detroit')
      ) AND (
        CASE
          WHEN ${params.time_start_select}::time > ${params.time_end_select}::time THEN
            (catches.caught_at AT TIME ZONE 'America/Detroit')::time >= ${params.time_start_select}::time
            OR (catches.caught_at AT TIME ZONE 'America/Detroit')::time <= ${params.time_end_select}::time
          ELSE
            (${params.time_start_select}::time IS NULL OR
              (catches.caught_at AT TIME ZONE 'America/Detroit')::time >= ${params.time_start_select}::time)
            AND (${params.time_end_select}::time IS NULL OR
              (catches.caught_at AT TIME ZONE 'America/Detroit')::time <= ${params.time_end_select}::time)
        END
      )
    ORDER BY catches.caught_at DESC, catches.catch_id
    LIMIT 20
    OFFSET ${params.offset};
  `;

  return catches.map(row => ({
    catchRecord: { ...row.catchRecord, caught_at: new Date(row.catchRecord.caught_at) },
    user: row.user,
    fishTaxon: { ...row.fishTaxon, created_at: new Date(row.fishTaxon.created_at) },
    previewKey: row.previewKey,
    speciesPreviewKey: row.speciesPreviewKey,
  }));
}

export async function getCatchById(catchId: string): Promise<CatchWithRelations | null> {
  const data = await sql`
    SELECT *
    FROM catches
    WHERE catch_id = ${catchId};
  `;
  
  if (!data || data.length === 0) {
    return null;
  }

  const catchRecord = data[0];

  const [user] = await sql`
    SELECT *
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

  const mappedImageKeys = imageKeys.map((image) => image.s3_key);

  return {
    catchRecord: catchRecord as Catch,
    user: user as User,
    fishTaxon: fishTaxon as FishTaxon,
    imageKeys: mappedImageKeys,
    previewKey: mappedImageKeys[0] ?? null,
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

export async function submitCatch(session: Session, submission: CatchSubmission) {
  const data = await sql`
    INSERT INTO catches (catch_id, taxon_id, user_id, pos, length_cm, weight_kg, bait_or_lure, notes, caught_at)
    SELECT ${submission.catch_id}, taxon_id, ${session.user.id},
      ST_SetSRID(ST_GeomFromGeoJSON(${submission.pos ? JSON.stringify(submission.pos) : null}), 4326)::geography,
      ${submission.length_cm}, ${submission.weight_kg}, ${submission.bait_or_lure}, ${submission.notes},
      ${submission.caught_at.toISOString()}
    FROM fish_taxa
    WHERE taxon_id = ${submission.taxon_id}
      AND regexp_replace(lower(scientific_name), '[^a-z0-9]', '', 'g') <> 'deletedfish'
      AND regexp_replace(lower(common_name), '[^a-z0-9]', '', 'g') <> 'deletedfish'
    ON CONFLICT (catch_id) DO NOTHING
    RETURNING catch_id
  `;

  if (data[0] || await ownsCatch(session, submission.catch_id)) return submission.catch_id;
  throw new Error('Catch could not be saved.');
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

export async function canUploadTaxonImage(session: Session, taxonId: string) {
  const [row] = await sql`
    SELECT 1 FROM fish_taxa
    WHERE taxon_id = ${taxonId}
      AND EXISTS (SELECT 1 FROM users WHERE user_id = ${session.user.id} AND role = 'admin')
  `;
  return Boolean(row);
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

export async function uploadCatchImage(
  session: Session,
  catchId: string,
  key: string,
  fileSize: number,
  width?: number,
  height?: number,
  imageId = crypto.randomUUID(),
) {
  const uid = session.user.id;
  const data = await sql`
    INSERT INTO catch_images (image_id, catch_id, s3_key, width, height, file_size)
    SELECT ${imageId}, ${catchId}, ${key}, ${width ?? null}, ${height ?? null}, ${fileSize}
    WHERE EXISTS (
      SELECT 1 FROM catches
      WHERE catch_id = ${catchId}
        AND user_id = ${uid}
        AND (to_jsonb(catches)->>'deleted_at') IS NULL
    )
    ON CONFLICT (image_id) DO NOTHING
    RETURNING image_id;
  `;

  if (data.length) return data;
  return sql`
    SELECT image_id FROM catch_images
    JOIN catches USING (catch_id)
    WHERE image_id = ${imageId} AND catch_id = ${catchId} AND s3_key = ${key}
      AND user_id = ${uid} AND (to_jsonb(catches)->>'deleted_at') IS NULL
  `;
}

export async function getImageKeyForTaxon(
  taxonId: string,
  rank?: number
) {
  const data = await sql`
    SELECT s3_key, rank
    FROM taxon_images
    WHERE taxon_id = ${taxonId}
    AND (rank = ${rank ?? null} OR rank IS NULL)
    ORDER BY rank NULLS LAST, image_id;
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
    AND (rank = ${rank ?? null} OR rank IS NULL)
    ORDER BY rank NULLS LAST, image_id;
  `;
  
  return data;
}
