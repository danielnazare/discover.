import type { License, LicenseCode } from "@/lib/types";

export const LICENSES: Record<LicenseCode, License> = {
  cc0: {
    code: "cc0",
    label: "CC0",
    url: "https://creativecommons.org/publicdomain/zero/1.0/",
    streamable: true,
  },
  "cc-by": {
    code: "cc-by",
    label: "CC BY",
    url: "https://creativecommons.org/licenses/by/4.0/",
    streamable: true,
  },
  "cc-by-sa": {
    code: "cc-by-sa",
    label: "CC BY-SA",
    url: "https://creativecommons.org/licenses/by-sa/4.0/",
    streamable: true,
  },
  "cc-by-nc": {
    code: "cc-by-nc",
    label: "CC BY-NC",
    url: "https://creativecommons.org/licenses/by-nc/4.0/",
    streamable: true,
  },
  "cc-by-nc-sa": {
    code: "cc-by-nc-sa",
    label: "CC BY-NC-SA",
    url: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
    streamable: true,
  },
  "all-rights-reserved": {
    code: "all-rights-reserved",
    label: "Tous droits réservés",
    url: null,
    streamable: false,
  },
};

export function license(code: LicenseCode): License {
  return LICENSES[code];
}
