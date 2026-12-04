/**
 * Curated Pharmaceutical Catalog, Pricing & Interaction Repository Adapter
 * Merges static baseline seeds with Firestore Admin-curated overrides cleanly.
 */

import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import {
  INTERACTION_REFERENCES,
  MEDICATION_CATALOG,
  MEDICINE_PRICES,
} from "@/lib/catalog/medicine-catalog";
import type {
  InteractionReference,
  MedicationCatalogItem,
  MedicinePrice,
} from "@/types";

const DEMO_CUSTOM_CATALOG_KEY = "smart_med_demo_custom_catalog";

function readDemoOverrides(): {
  catalog: MedicationCatalogItem[];
  prices: MedicinePrice[];
  interactions: InteractionReference[];
} {
  if (typeof window === "undefined") {
    return { catalog: [], prices: [], interactions: [] };
  }
  try {
    const raw = localStorage.getItem(DEMO_CUSTOM_CATALOG_KEY);
    if (!raw) return { catalog: [], prices: [], interactions: [] };
    const parsed = JSON.parse(raw);
    return {
      catalog: Array.isArray(parsed.catalog) ? parsed.catalog : [],
      prices: Array.isArray(parsed.prices) ? parsed.prices : [],
      interactions: Array.isArray(parsed.interactions) ? parsed.interactions : [],
    };
  } catch {
    return { catalog: [], prices: [], interactions: [] };
  }
}

export function saveDemoCatalogOverride(params: {
  catalogItem?: MedicationCatalogItem;
  priceItem?: MedicinePrice;
  interactionItem?: InteractionReference;
}) {
  if (typeof window === "undefined") return;
  const current = readDemoOverrides();
  if (params.catalogItem) {
    current.catalog = [
      params.catalogItem,
      ...current.catalog.filter((c) => c.catalogId !== params.catalogItem!.catalogId),
    ];
  }
  if (params.priceItem) {
    current.prices = [
      params.priceItem,
      ...current.prices.filter((p) => p.priceId !== params.priceItem!.priceId),
    ];
  }
  if (params.interactionItem) {
    current.interactions = [
      params.interactionItem,
      ...current.interactions.filter(
        (i) => i.interactionId !== params.interactionItem!.interactionId
      ),
    ];
  }
  localStorage.setItem(DEMO_CUSTOM_CATALOG_KEY, JSON.stringify(current));
}

function mergeById<T>(baseline: T[], overrides: T[], getId: (item: T) => string): T[] {
  const map = new Map<string, T>();
  baseline.forEach((item) => map.set(getId(item), item));
  overrides.forEach((item) => map.set(getId(item), item));
  return Array.from(map.values());
}

/**
 * Fetches curated medication catalog, dated prices, and clinical interaction references.
 */
export async function fetchRepositoryCatalogBundle(isDemo = false): Promise<{
  catalog: MedicationCatalogItem[];
  prices: MedicinePrice[];
  interactions: InteractionReference[];
  source: "FIRESTORE_ADAPTER" | "DEMO_LOCAL" | "STATIC_SEED";
}> {
  if (isDemo) {
    const overrides = readDemoOverrides();
    return {
      catalog: mergeById(MEDICATION_CATALOG, overrides.catalog, (c) => c.catalogId),
      prices: mergeById(MEDICINE_PRICES, overrides.prices, (p) => p.priceId),
      interactions: mergeById(
        INTERACTION_REFERENCES,
        overrides.interactions,
        (i) => i.interactionId
      ),
      source: "DEMO_LOCAL",
    };
  }

  try {
    const [catSnap, priceSnap, interSnap] = await Promise.all([
      getDocs(collection(db, "medicationCatalog")),
      getDocs(collection(db, "medicinePrices")),
      getDocs(collection(db, "interactionReferences")),
    ]);

    const fsCat = catSnap.docs.map((d) => ({
      catalogId: d.id,
      ...(d.data() as Omit<MedicationCatalogItem, "catalogId">),
    }));
    const fsPrice = priceSnap.docs.map((d) => ({
      priceId: d.id,
      ...(d.data() as Omit<MedicinePrice, "priceId">),
    }));
    const fsInter = interSnap.docs.map((d) => ({
      interactionId: d.id,
      ...(d.data() as Omit<InteractionReference, "interactionId">),
    }));

    return {
      catalog: mergeById(MEDICATION_CATALOG, fsCat, (c) => c.catalogId),
      prices: mergeById(MEDICINE_PRICES, fsPrice, (p) => p.priceId),
      interactions: mergeById(INTERACTION_REFERENCES, fsInter, (i) => i.interactionId),
      source:
        fsCat.length > 0 || fsPrice.length > 0 || fsInter.length > 0
          ? "FIRESTORE_ADAPTER"
          : "STATIC_SEED",
    };
  } catch {
    return {
      catalog: MEDICATION_CATALOG,
      prices: MEDICINE_PRICES,
      interactions: INTERACTION_REFERENCES,
      source: "STATIC_SEED",
    };
  }
}
