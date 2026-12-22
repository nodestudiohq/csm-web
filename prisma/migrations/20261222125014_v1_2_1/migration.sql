/*
  Warnings:

  - Made the column `uploader_id` on table `media` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE `media` DROP FOREIGN KEY `media_uploader_id_fkey`;

-- DropIndex
DROP INDEX `media_uploader_id_fkey` ON `media`;

-- AlterTable
ALTER TABLE `media` MODIFY `uploader_id` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `media` ADD CONSTRAINT `media_uploader_id_fkey` FOREIGN KEY (`uploader_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
