/*
  Warnings:

  - Added the required column `category_id` to the `podcasts` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `podcasts` ADD COLUMN `category_id` INTEGER NOT NULL,
    ADD COLUMN `description` TEXT NULL,
    ADD COLUMN `thumbnail_id` INTEGER NULL,
    MODIFY `youtube_id` VARCHAR(11) NULL;

-- CreateTable
CREATE TABLE `podcast_categories` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(100) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `podcast_categories_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `podcasts_category_id_created_at_idx` ON `podcasts`(`category_id`, `created_at`);

-- CreateIndex
CREATE INDEX `podcasts_created_at_idx` ON `podcasts`(`created_at`);

-- AddForeignKey
ALTER TABLE `podcasts` ADD CONSTRAINT `podcasts_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `podcast_categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `podcasts` ADD CONSTRAINT `podcasts_thumbnail_id_fkey` FOREIGN KEY (`thumbnail_id`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
