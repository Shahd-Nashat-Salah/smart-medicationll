import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser, requireAuthenticatedUser } from "@/lib/api/auth-guard";
import { adminDb } from "@/lib/firebase/admin";
import {
  INTERACTION_REFERENCES,
  MEDICATION_CATALOG,
  MEDICINE_PRICES,
} from "@/lib/catalog/medicine-catalog";

export const dynamic = "force-dynamic";

const CatalogMutationSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("CATALOG_ITEM"),
    catalogId: z.string().min(2),
    brandName: z.string().min(1),
    genericName: z.string().min(1),
    activeIngredient: z.string().min(1),
    strength: z.string().min(1),
    form: z.enum([
      "TABLET",
      "CAPSULE",
      "LIQUID",
      "INJECTION",
      "INHALER",
      "DROPS",
      "PATCH",
      "OTHER",
    ]),
    releaseType: z.enum(["IMMEDIATE", "EXTENDED", "DELAYED"]).default("IMMEDIATE"),
    barcodes: z.array(z.string()).default([]),
    therapeuticClass: z.string().default("General"),
    source: z.string().default("Admin Curated Formulary"),
    updatedAt: z.string().default(() => new Date().toISOString().split("T")[0]),
  }),
  z.object({
    kind: z.literal("PRICE_SNAPSHOT"),
    priceId: z.string().min(2),
    catalogId: z.string().min(2),
    brandName: z.string().min(1),
    activeIngredient: z.string().min(1),
    strength: z.string().min(1),
    form: z.enum([
      "TABLET",
      "CAPSULE",
      "LIQUID",
      "INJECTION",
      "INHALER",
      "DROPS",
      "PATCH",
      "OTHER",
    ]),
    releaseType: z.enum(["IMMEDIATE", "EXTENDED", "DELAYED"]).optional(),
    packSize: z.number().int().positive(),
    packUnit: z.string().min(1).default("tablets"),
    priceAmount: z.number().positive(),
    currency: z.string().min(2).max(6).default("EGP"),
    source: z.string().min(2),
    observedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
  z.object({
    kind: z.literal("INTERACTION_RULE"),
    interactionId: z.string().min(2),
    ingredientA: z.string().min(1),
    ingredientB: z.string().min(1),
    severity: z.enum(["LOW", "MEDIUM", "HIGH"]),
    mechanism: z.string().min(2),
    clinicalSummary: z.string().min(2),
    recommendation: z.string().min(2),
    source: z.string().min(2),
    versionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
  z.object({
    kind: z.literal("SEED_BASELINE"),
  }),
]);

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  try {
    const [catSnap, priceSnap, interSnap] = await Promise.all([
      adminDb.collection("medicationCatalog").get(),
      adminDb.collection("medicinePrices").get(),
      adminDb.collection("interactionReferences").get(),
    ]);
    return NextResponse.json({
      catalogCount: catSnap.size || MEDICATION_CATALOG.length,
      priceCount: priceSnap.size || MEDICINE_PRICES.length,
      interactionCount: interSnap.size || INTERACTION_REFERENCES.length,
      firestoreSeeded: catSnap.size > 0 || priceSnap.size > 0 || interSnap.size > 0,
    });
  } catch (err) {
    console.error("[api/admin/catalog] GET error:", err);
    return NextResponse.json({ error: "Unable to read catalog stats." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const adminCheck = await requireAdminUser(req);
  if (!adminCheck.ok) return adminCheck.response;

  try {
    const body = await req.json();
    const parsed = CatalogMutationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid catalog payload." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.kind === "SEED_BASELINE") {
      const batch = adminDb.batch();
      MEDICATION_CATALOG.forEach((item) => {
        batch.set(adminDb.collection("medicationCatalog").doc(item.catalogId), item, {
          merge: true,
        });
      });
      MEDICINE_PRICES.forEach((price) => {
        batch.set(adminDb.collection("medicinePrices").doc(price.priceId), price, {
          merge: true,
        });
      });
      INTERACTION_REFERENCES.forEach((inter) => {
        batch.set(adminDb.collection("interactionReferences").doc(inter.interactionId), inter, {
          merge: true,
        });
      });
      await batch.commit();
      return NextResponse.json({
        ok: true,
        seeded: {
          catalog: MEDICATION_CATALOG.length,
          prices: MEDICINE_PRICES.length,
          interactions: INTERACTION_REFERENCES.length,
        },
      });
    }

    if (data.kind === "CATALOG_ITEM") {
      const { kind: _k, ...item } = data;
      await adminDb.collection("medicationCatalog").doc(item.catalogId).set(item, { merge: true });
      return NextResponse.json({ ok: true, id: item.catalogId });
    }

    if (data.kind === "PRICE_SNAPSHOT") {
      const { kind: _k, ...price } = data;
      const pricePerUnit = Number((price.priceAmount / price.packSize).toFixed(2));
      await adminDb
        .collection("medicinePrices")
        .doc(price.priceId)
        .set({ ...price, pricePerUnit }, { merge: true });
      return NextResponse.json({ ok: true, id: price.priceId, pricePerUnit });
    }

    const { kind: _k, ...rule } = data;
    await adminDb
      .collection("interactionReferences")
      .doc(rule.interactionId)
      .set(rule, { merge: true });
    return NextResponse.json({ ok: true, id: rule.interactionId });
  } catch (err) {
    console.error("[api/admin/catalog] POST error:", err);
    return NextResponse.json({ error: "Unable to save catalog update." }, { status: 500 });
  }
}
