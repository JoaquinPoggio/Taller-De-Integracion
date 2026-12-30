-- CreateTable
CREATE TABLE "uso_cupon" (
    "cuponId" INTEGER NOT NULL,
    "usuarioId" INTEGER NOT NULL,
    "fechaUso" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "uso_cupon_pkey" PRIMARY KEY ("cuponId","usuarioId")
);

-- AddForeignKey
ALTER TABLE "uso_cupon" ADD CONSTRAINT "uso_cupon_cuponId_fkey" FOREIGN KEY ("cuponId") REFERENCES "cupones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uso_cupon" ADD CONSTRAINT "uso_cupon_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
