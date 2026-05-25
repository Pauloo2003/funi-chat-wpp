import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.funnel.findFirst({ where: { name: "Funil Inicial" } });
  if (existing) {
    console.log("Seed: Funil Inicial ja existe");
    return;
  }

  await prisma.funnel.create({
    data: {
      name: "Funil Inicial",
      isActive: true,
      definition: JSON.stringify({
        steps: [
          { id: 1, type: "message", text: "Ola! Obrigado pelo contato." },
          { id: 2, type: "delay", minMs: 800, maxMs: 1500 },
          { id: 3, type: "message", text: "Posso ajudar com seu pedido? Responda sim ou nao." },
          { id: 4, type: "wait" }
        ]
      })
    }
  });

  console.log("Seed: Funil Inicial criado");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
