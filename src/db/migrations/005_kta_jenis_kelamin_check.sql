ALTER TABLE kta_registrations DROP CONSTRAINT IF EXISTS kta_registrations_jenis_kelamin_check;
UPDATE kta_registrations SET jenis_kelamin = 'LAKI_LAKI' WHERE jenis_kelamin = 'L';
UPDATE kta_registrations SET jenis_kelamin = 'PEREMPUAN' WHERE jenis_kelamin = 'P';
ALTER TABLE kta_registrations ADD CONSTRAINT kta_registrations_jenis_kelamin_check CHECK (jenis_kelamin IN ('LAKI_LAKI', 'PEREMPUAN'));
