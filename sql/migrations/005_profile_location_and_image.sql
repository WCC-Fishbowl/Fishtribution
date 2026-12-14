ALTER TABLE users
    ADD COLUMN IF NOT EXISTS profile_location varchar(100),
    ADD COLUMN IF NOT EXISTS profile_image_key text;
