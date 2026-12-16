import java.util.ArrayList;
import java.util.List;

public class Simulation {
  private static Cache need(Cache c) {
    if (c == null) throw new IllegalArgumentException("Configure the cache first");
    return c;
  }

  private static boolean isNumber(Op o, String key) {
    Object v = o.raw(key);
    return v instanceof Long || v instanceof Double;
  }

  /** A value as JavaScript's template string would print it (whole numbers without ".0"). */
  private static String text(Op o, String key) {
    Object v = o.raw(key);
    if (v instanceof Double) {
      double d = (Double) v;
      if (d == Math.rint(d) && Math.abs(d) < 1e15) return String.valueOf((long) d);
      return String.valueOf(d);
    }
    return o.str(key);
  }

  public static List<String> simulate(List<Op> script) {
    Cache cache = null;
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "config": {
          String kind = o.has("policy") ? o.str("policy") : "undefined";
          EvictionPolicy policy;
          if (kind.equals("lru")) policy = new LruPolicy();
          else if (kind.equals("fifo")) policy = new FifoPolicy();
          else if (kind.equals("lfu")) policy = new LfuPolicy();
          else throw new IllegalArgumentException("Unknown policy " + kind);
          boolean whole = isNumber(o, "capacity") && o.isWhole("capacity");
          cache = new Cache(whole ? o.num("capacity") : 0, whole, policy);
          out.add(policy.name() + " cache, capacity " + o.num("capacity"));
          break;
        }
        case "put": {
          boolean atWhole = isNumber(o, "at") && o.isWhole("at");
          boolean hasTtl = o.has("ttl");
          boolean ttlWhole = hasTtl && isNumber(o, "ttl") && o.isWhole("ttl");
          out.add(need(cache).put(o.str("key"), text(o, "value"), atWhole ? o.num("at") : 0, atWhole, hasTtl, ttlWhole ? o.num("ttl") : 0, ttlWhole));
          break;
        }
        case "get": {
          boolean atWhole = isNumber(o, "at") && o.isWhole("at");
          out.add(need(cache).get(o.str("key"), atWhole ? o.num("at") : 0, atWhole));
          break;
        }
        case "stats":
          out.add(need(cache).stats());
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
