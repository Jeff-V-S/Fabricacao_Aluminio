import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Prisma, PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as typeof globalThis & { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

interface ActionBody {
  action?: 'CREATE' | 'UPDATE' | 'UPDATE_STAGE' | 'DELETE';
  id?: string;
  stage?: string;
  name?: string;
  code?: string;
  client?: string;
  priority?: string;
  /** Fabricação, Remodelagem ou Manutenção; vazio apaga. */
  serviceType?: string | null;
  /** Tabela de peças { columns, rows }. */
  parts?: { columns: unknown[]; rows: unknown[][]; done?: unknown[] } | null;
  orderNumber?: string;
  quantityTotal?: number | string | null;
  quantityDelivered?: number | string | null;
  /** Data no formato AAAA-MM-DD; vazio ou null apaga a data. */
  dueDate?: string | null;
  notes?: string;
}

/** Número inteiro >= 0, ou null quando vazio/inválido. */
const toQuantity = (value: number | string | null | undefined) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= 0 ? n : null;
};

/** Guarda a data à meia-noite UTC para não "andar" um dia por causa do fuso horário. */
const toDueDate = (value: string | null | undefined) => {
  if (!value) return null;
  const d = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** Tabela de peças só com texto; null apaga. */
const toParts = (value: ActionBody['parts']) => {
  if (!value || !Array.isArray(value.columns) || !Array.isArray(value.rows)) return Prisma.DbNull;
  const done = Array.isArray(value.done) ? value.done : [];
  return {
    columns: value.columns.map(c => String(c ?? '')),
    rows: value.rows.map(row => (Array.isArray(row) ? row.map(c => String(c ?? '')) : [])),
    // Uma marca de "pronta" por linha.
    done: value.rows.map((_, i) => done[i] === true)
  };
};

/** Campos extras da OS, só os que vieram na requisição. */
const extraFields = (body: ActionBody) => ({
  ...(body.serviceType !== undefined && { serviceType: body.serviceType || null }),
  ...(body.parts !== undefined && { parts: toParts(body.parts) }),
  ...(body.orderNumber !== undefined && { orderNumber: body.orderNumber }),
  ...(body.quantityTotal !== undefined && { quantityTotal: toQuantity(body.quantityTotal) }),
  ...(body.quantityDelivered !== undefined && { quantityDelivered: toQuantity(body.quantityDelivered) }),
  ...(body.dueDate !== undefined && { dueDate: toDueDate(body.dueDate) }),
  ...(body.notes !== undefined && { notes: body.notes })
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      const activities = await prisma.activity.findMany({
        orderBy: { createdAt: 'asc' }
      });
      return res.status(200).json(activities);
    }

    if (req.method === 'POST') {
      const body = (req.body || {}) as ActionBody;
      const { action, id, stage, name, code, client, priority } = body;

      if (action === 'CREATE') {
        const newAct = await prisma.activity.create({
          data: {
            name: name || 'Sem Nome',
            code: code || 'ALU-000',
            client: client || '',
            stage: stage || 'Separação',
            priority: priority || 'Média',
            ...extraFields(body)
          }
        });
        return res.status(200).json(newAct);
      }

      if (action === 'UPDATE' && id) {
        const updated = await prisma.activity.update({
          where: { id },
          data: {
            ...(name !== undefined && { name: name || 'Sem Nome' }),
            ...(code !== undefined && { code: code || 'ALU-000' }),
            ...(client !== undefined && { client }),
            ...(stage !== undefined && { stage }),
            ...(priority !== undefined && { priority }),
            ...extraFields(body)
          }
        });
        return res.status(200).json(updated);
      }

      if (action === 'UPDATE_STAGE' && id && stage) {
        const updated = await prisma.activity.update({
          where: { id },
          data: { stage }
        });
        return res.status(200).json(updated);
      }

      if (action === 'DELETE' && id) {
        await prisma.activity.delete({
          where: { id }
        });
        return res.status(200).json({ success: true });
      }

      return res.status(400).json({ error: 'Ação inválida' });
    }

    return res.status(405).json({ error: 'Método não permitido' });
  } catch (error) {
    console.error('Erro no Prisma/Neon:', error);
    // Se for requisição GET e der erro de tabela, responde com lista vazia para evitar erro 500 no navegador
    if (req.method === 'GET') {
      return res.status(200).json([]);
    }
    const message = error instanceof Error ? error.message : 'Erro desconhecido';
    return res.status(500).json({ error: message });
  }
}
