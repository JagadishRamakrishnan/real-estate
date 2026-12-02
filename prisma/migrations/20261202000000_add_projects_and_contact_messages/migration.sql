CREATE TABLE "Project" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "place" VARCHAR(180) NOT NULL,
    "status" VARCHAR(80) NOT NULL,
    "type" VARCHAR(100) NOT NULL,
    "image" VARCHAR(2048) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ContactMessage" (
    "id" UUID NOT NULL,
    "fullName" VARCHAR(120) NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "interest" VARCHAR(80) NOT NULL,
    "message" VARCHAR(4000) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Project_createdAt_id_idx" ON "Project"("createdAt", "id");
CREATE INDEX "ContactMessage_createdAt_id_idx" ON "ContactMessage"("createdAt", "id");

INSERT INTO "Project" ("id", "name", "place", "status", "type", "image", "updatedAt")
VALUES
    (
        '10000000-0000-4000-8000-000000000003',
        'The Canopy',
        'Saravanampatti, Coimbatore',
        'Now selling',
        'Garden residences',
        'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85',
        CURRENT_TIMESTAMP
    ),
    (
        '10000000-0000-4000-8000-000000000002',
        'Aurelia by the Lake',
        'Whitefield, Bengaluru',
        'Coming soon',
        'Urban apartments',
        'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=85',
        CURRENT_TIMESTAMP
    ),
    (
        '10000000-0000-4000-8000-000000000001',
        'Coastline Villas',
        'Neelankarai, Chennai',
        'In progress',
        'Private villas',
        'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85',
        CURRENT_TIMESTAMP
    );
