import { z } from "zod";

export const ADDRESS_LABELS = ["home", "work", "other"] as const;

export const addressFormSchema = z
  .object({
    label: z.enum(ADDRESS_LABELS, {
      error: "Please select an address label",
    }),
    firstName: z.string().trim().min(1, "First name is required"),
    lastName: z.string().trim().min(1, "Last name is required"),
    street: z.string().trim().min(1, "Street address is required"),
    city: z.string().trim().min(1, "City is required"),
    state: z.string().trim().min(1, "State / division is required"),
    zipCode: z.string().trim().min(1, "ZIP / postal code is required"),
    country: z.string().trim().min(1, "Country is required"),
    phone: z.string().trim().min(1, "Phone number is required"),
    isDefault: z.boolean().default(false),
  })
  .strict();

export type AddressFormInput = z.infer<typeof addressFormSchema>;

export const EMPTY_ADDRESS_FORM: AddressFormInput = {
  label: "home",
  firstName: "",
  lastName: "",
  street: "",
  city: "",
  state: "",
  zipCode: "",
  country: "",
  phone: "",
  isDefault: false,
};
