CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS dapil_routing (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    kecamatan VARCHAR(50) NOT NULL UNIQUE CHECK (
        kecamatan IN (
            'Batumarmar', 'Galis', 'Kadur', 'Larangan', 'Pademawu',
            'Pakong', 'Palengaan', 'Pamekasan', 'Pasean', 'Pegantenan',
            'Proppo', 'Tlanakan', 'Waru'
        )
    ),
    dapil VARCHAR(20) NOT NULL,
    assigned_to VARCHAR(100) NOT NULL,
    staff_phone VARCHAR(20) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dapil_routing_kecamatan
    ON dapil_routing USING btree (kecamatan);

INSERT INTO dapil_routing (kecamatan, dapil, assigned_to, staff_phone) VALUES
    ('Pamekasan',  'Dapil 1', 'Staf Ahli Suryono (Dapil 1)',     '6287750606576'),
    ('Tlanakan',   'Dapil 1', 'Staf Ahli Suryono (Dapil 1)',     '6287750606576'),
    ('Proppo',     'Dapil 2', 'Staf Ahli H. Imam Ghozali (Dapil 2)', '6287750606576'),
    ('Palengaan',  'Dapil 2', 'Staf Ahli H. Imam Ghozali (Dapil 2)', '6287750606576'),
    ('Batumarmar', 'Dapil 3', 'Staf Ahli Juma''ah (Dapil 3)',     '6287750606576'),
    ('Pasean',     'Dapil 3', 'Staf Ahli Juma''ah (Dapil 3)',     '6287750606576'),
    ('Waru',       'Dapil 3', 'Staf Ahli Juma''ah (Dapil 3)',     '6287750606576'),
    ('Galis',      'Dapil 5', 'Staf Ahli Ita Kusmita (Dapil 5)',  '6287750606576'),
    ('Larangan',   'Dapil 5', 'Staf Ahli Ita Kusmita (Dapil 5)',  '6287750606576'),
    ('Pademawu',   'Dapil 5', 'Staf Ahli Ita Kusmita (Dapil 5)',  '6287750606576'),
    ('Kadur',      'Default', 'Humas DPD PKS Pamekasan (Default)', '6287750606576'),
    ('Pakong',     'Default', 'Humas DPD PKS Pamekasan (Default)', '6287750606576'),
    ('Pegantenan', 'Default', 'Humas DPD PKS Pamekasan (Default)', '6287750606576')
ON CONFLICT (kecamatan) DO UPDATE SET
    dapil = EXCLUDED.dapil,
    assigned_to = EXCLUDED.assigned_to,
    staff_phone = EXCLUDED.staff_phone;
