// normalize bank offers to array of strings
const extractBankOffers = (entry) => {
  if (!entry.bankOffers) return [];
  if (Array.isArray(entry.bankOffers)) {
    return entry.bankOffers.map(o => {
      if (typeof o === "string") return o;
      if (o.description) return `${o.type ? o.type + ": " : ""}${o.description}`;
      return JSON.stringify(o);
    });
  }
  return [];
};

// improved parser for variant and color
const parseVariantAndColor = (fullName) => {
  // strip trailing pipe-style descriptors after '|' to reduce noise
  const cleaned = fullName.split("|")[0].trim();

  // collect all parenthesis groups
  const parenMatches = [...cleaned.matchAll(/\(([^)]+)\)/g)].map(m => m[1]);

  let color = "Unknown";
  let variantParts = [];

  if (parenMatches.length >= 1) {
    // First group often has color and maybe storage: "Awesome Lilac, 128 GB"
    const first = parenMatches[0];
    const pieces = first.split(",").map(p => p.trim());
    if (pieces.length >= 2) {
      color = pieces[0];
      variantParts.push(pieces.slice(1).join(" "));
    } else {
      // maybe first group is just color or just variant part; decide heuristically
      const hasSizeOrRam = /\d+\s?GB/i.test(first);
      if (hasSizeOrRam) {
        variantParts.push(first);
      } else {
        color = first;
      }
    }

    // Other groups likely contain RAM or storage
    for (let i = 1; i < parenMatches.length; i++) {
      variantParts.push(parenMatches[i]);
    }
  } else {
    // fallback: try to extract known patterns like "8GB RAM", "128 GB" from name
    const sizeMatches = fullName.match(/\d+\s?GB/i);
    if (sizeMatches) variantParts.push(sizeMatches[0]);
  }

  // normalize variantParts: prioritize storage + RAM ordering
  // simple dedupe
  variantParts = Array.from(new Set(variantParts.map(p => p.replace(/\s{2,}/g, " ").trim())));

  let variant_name = variantParts.join(" + ");
  if (!variant_name) variant_name = fullName; // ultimate fallback

  return { variant_name, color };
};

const reshapeToSingleProduct = (raw, productDisplayName) => {
  const platformsData = raw.products || {};
  const platformKeys = Object.keys(platformsData);
  const variantMap = new Map();

  platformKeys.forEach((platform) => {
    const list = platformsData[platform] || [];
    list.forEach((entry) => {
      const { variant_name, color } = parseVariantAndColor(entry.name || "");
      if (!variantMap.has(variant_name)) variantMap.set(variant_name, new Map());
      const colorMap = variantMap.get(variant_name);
      if (!colorMap.has(color)) {
        colorMap.set(color, {
          color,
          platforms: {},
          images: new Set(),
          visuals: {}
        });
      }
      const bucket = colorMap.get(color);

      // collect image(s)
      if (entry.image) bucket.images.add(entry.image);

      // collect URLs (primary + others if any)
      const urls = [];
      if (entry.url) urls.push(entry.url);
      if (entry.product_url && entry.product_url !== entry.url) urls.push(entry.product_url);
      if (entry.alternateUrls && Array.isArray(entry.alternateUrls)) {
        urls.push(...entry.alternateUrls);
      }

      bucket.platforms[platform] = {
        price: entry.price ? entry.price.toString().replace(/[₹,]/g, "").trim() : null,
        available: true,
        bankOffers: extractBankOffers(entry),
        urls: Array.from(new Set(urls)),
        rating: entry.rating ?? null,
        sentiment: entry.sentiment ?? null
      };
    });
  });

  // finalize variants array
  const variants = [];
  for (const [variant_name, colorMap] of variantMap.entries()) {
    const colors = [];
    for (const [, colorBucket] of colorMap.entries()) {
      // ensure every platform exists explicitly
      platformKeys.forEach((platform) => {
        if (!colorBucket.platforms[platform]) {
          colorBucket.platforms[platform] = {
            price: null,
            available: false,
            bankOffers: [],
            urls: [],
            rating: null,
            sentiment: null
          };
        }
      });
      colors.push({
        color: colorBucket.color,
        images: Array.from(colorBucket.images), // deduped array
        platforms: colorBucket.platforms,
        visuals: colorBucket.visuals
      });
    }
    variants.push({
      variant_name,
      colors
    });
  }

  return {
    product: productDisplayName || raw.geminiData?.corrected_name || "Unknown Product",
    variants
  };
};
export default reshapeToSingleProduct;

export { reshapeToSingleProduct, extractBankOffers, parseVariantAndColor };