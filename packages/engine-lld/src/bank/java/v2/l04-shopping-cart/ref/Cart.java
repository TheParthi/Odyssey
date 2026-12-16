import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Cart {
  private static final Map<String, Coupon> COUPONS = new HashMap<>();
  static {
    COUPONS.put("SAVE10", new PercentOff(10));
    COUPONS.put("FLAT5", new MinSpendFlatOff(500, 3000));
  }

  private final Map<String, CartLine> lines = new LinkedHashMap<>();
  private Coupon coupon = null;
  private final List<BuyTwoGetOneFree> promotions = new ArrayList<>();
  private final Catalog catalog;

  Cart(Catalog catalog) {
    this.catalog = catalog;
  }

  public String add(String sku, double rawQty) {
    if (rawQty != Math.floor(rawQty) || rawQty < 1) throw new IllegalArgumentException("Quantity must be a whole number of at least 1");
    long qty = (long) rawQty;
    Product product = catalog.get(sku);
    CartLine existing = lines.get(sku);
    long already = existing == null ? 0 : existing.qty();
    if (already + qty > product.stock()) return "refused: only " + product.stock() + " of " + product.name() + " in stock";
    CartLine line = existing == null ? new CartLine(product, 0) : existing;
    line.addQty(qty);
    lines.put(sku, line);
    return "added " + qty + " × " + product.name();
  }

  public String remove(String sku) {
    return lines.remove(sku) != null ? "removed " + sku : "nothing to remove for " + sku;
  }

  public String apply(String code) {
    Coupon found = COUPONS.get(code);
    if (found == null) throw new IllegalArgumentException("Unknown coupon " + code);
    coupon = found;
    return "coupon " + code + " applied";
  }

  public String promote(String sku) {
    Product product = catalog.get(sku);
    promotions.add(new BuyTwoGetOneFree(sku));
    return "promotion buy 2 get 1 free on " + product.name();
  }

  public Totals totals() {
    long subtotal = 0;
    for (CartLine line : lines.values()) subtotal += line.amount();
    long promo = 0;
    for (BuyTwoGetOneFree p : promotions) promo += p.discount(lines);
    long discount = Math.min(subtotal, promo + (coupon == null ? 0 : coupon.discount(subtotal - promo)));
    return new Totals(subtotal, discount, subtotal - discount);
  }

  public String checkout() {
    if (lines.isEmpty()) return "refused: cart is empty";
    long total = totals().total();
    for (CartLine line : lines.values()) line.product().removeStock(line.qty());
    lines.clear();
    coupon = null;
    return "order placed: " + total;
  }
}
