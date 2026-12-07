-- AlterTable
ALTER TABLE "muestra" ADD COLUMN     "id_usuario_lider" INTEGER,
ADD COLUMN     "responsable_encargado" VARCHAR(100);

-- AlterTable
ALTER TABLE "usuario" ADD COLUMN     "firma" TEXT;

-- AddForeignKey
ALTER TABLE "muestra" ADD CONSTRAINT "muestra_id_usuario_lider_fkey" FOREIGN KEY ("id_usuario_lider") REFERENCES "usuario"("id_usuario") ON DELETE SET NULL ON UPDATE CASCADE;
