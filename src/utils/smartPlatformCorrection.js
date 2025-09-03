export function smartPlatformCorrection(platforms, category, query) {
  const corrected = { ...platforms }; // clone to avoid mutating original
  const cat = category?.toLowerCase?.() || "";
  const q = query?.toLowerCase?.() || "";

  // ✅ Myntra logic
  if (!corrected.myntra) {
    if (
      cat.includes("fashion") ||
      cat.includes("clothing") ||
      cat.includes("shoes") ||
      cat.includes("apparel") ||
      q.includes("kurta") ||
      q.includes("saree") ||
      q.includes("jeans") ||
      q.includes("shirt") ||
      q.includes("t-shirt") ||
      q.includes("shoes") ||
      q.includes("heels") ||
      q.includes("lehenga")
    ) {
      corrected.myntra = true;
    }
  }

  // ✅ Meesho logic
  if (!corrected.meesho) {
    if (
      cat.includes("fashion") ||
      cat.includes("home") ||
      cat.includes("decor") ||
      q.includes("decor") ||
      q.includes("bedsheet") ||
      q.includes("lehenga") ||
      q.includes("saree") ||
      q.includes("jewellery") ||
      q.includes("bracelet") ||
      q.includes("homedecor")
    ) {
      corrected.meesho = true;
    }
  }

  // 🟡 You can add more logic for Flipkart/Amazon if ever needed
  return corrected;
}
