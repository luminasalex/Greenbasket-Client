import type { StaticImageData } from "next/image";
import catFruitsImg from "@/assets/images/cat_fruits_1798096988263.jpg";
import catVegetablesImg from "@/assets/images/cat_vegetables_1798096991059.jpg";
import catFishSeafoodImg from "@/assets/images/cat_fish_seafood_1798096988883.jpg";
import catMeatPoultryImg from "@/assets/images/cat_meat_poultry_1798096989084.jpg";
import catDairyMilkImg from "@/assets/images/cat_dairy_milk_1798096989305.jpg";
import catRiceGrainsImg from "@/assets/images/cat_rice_grains_1798096989319.jpg";
import catPulsesLentilsImg from "@/assets/images/cat_pulses_lentils_1798096989492.jpg";
import catOilGheeImg from "@/assets/images/cat_oil_ghee_1798096988872.jpg";
import catSpicesMasalaImg from "@/assets/images/cat_spices_masala_1798096990680.jpg";
import catSnacksInstantImg from "@/assets/images/cat_snacks_instant_1798097207078.jpg";
import catBakeryBreakfastImg from "@/assets/images/cat_bakery_breakfast_1798097209410.jpg";
import catBeveragesImg from "@/assets/images/cat_beverages_1798097207889.jpg";
import catFrozenFoodImg from "@/assets/images/cat_frozen_food_1798097209306.jpg";
import catSweetsDessertsImg from "@/assets/images/cat_sweets_desserts_1798097208921.jpg";
import catBabyCareImg from "@/assets/images/cat_baby_care_1798097208113.jpg";
import catPersonalCareImg from "@/assets/images/cat_personal_care_1798097209691.jpg";
import catHouseholdCleaningImg from "@/assets/images/cat_household_cleaning_1798097210110.jpg";
import catOrganicHealthImg from "@/assets/images/cat_organic_health_1798097211088.jpg";

const CATEGORY_IMAGE_MAP: Record<string, StaticImageData> = {
  fruits: catFruitsImg,
  vegetables: catVegetablesImg,
  "fish-and-seafood": catFishSeafoodImg,
  "meat-and-poultry": catMeatPoultryImg,
  "dairy-and-milk": catDairyMilkImg,
  "rice-and-grains": catRiceGrainsImg,
  "pulses-and-lentils": catPulsesLentilsImg,
  "oil-and-ghee": catOilGheeImg,
  "spices-and-masala": catSpicesMasalaImg,
  "snacks-and-instant-food": catSnacksInstantImg,
  "bakery-and-breakfast": catBakeryBreakfastImg,
  beverages: catBeveragesImg,
  "frozen-and-ready-to-cook": catFrozenFoodImg,
  "sweets-and-desserts": catSweetsDessertsImg,
  "baby-food-and-care": catBabyCareImg,
  "personal-care": catPersonalCareImg,
  "household-and-cleaning": catHouseholdCleaningImg,
  "organic-and-health-foods": catOrganicHealthImg,
};

export function getCategoryFallbackImage(slug?: string): StaticImageData | undefined {
  if (!slug) return undefined;
  return CATEGORY_IMAGE_MAP[slug.toLowerCase()];
}
