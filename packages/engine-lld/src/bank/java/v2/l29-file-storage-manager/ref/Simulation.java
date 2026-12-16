import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    StorageService s = new StorageService();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "mkdir":
          out.add(s.mkdir(o.str("user"), o.str("path")));
          break;
        case "upload":
          out.add(s.upload(o.str("user"), o.str("path"), o.str("content")));
          break;
        case "read":
          out.add(s.read(o.str("user"), o.str("path"), index(o), o.has("version") ? text(o) : null));
          break;
        case "restore":
          out.add(s.restore(o.str("user"), o.str("path"), index(o), o.has("version") ? text(o) : "undefined"));
          break;
        case "share":
          out.add(s.share(o.str("user"), o.str("path"), o.str("with"), o.str("role")));
          break;
        case "delete":
          out.add(s.delete(o.str("user"), o.str("path")));
          break;
        case "ls":
          out.add(s.ls(o.str("user"), o.str("path")));
          break;
        case "quota":
          out.add(s.setQuota(o.str("user"), o.num("bytes"), o.isWhole("bytes")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }

  /** The version as a whole-number index, or null when it is missing or not a whole number. */
  private static Long index(Op o) {
    if (!o.has("version")) return null;
    double d = o.dbl("version");
    return d == Math.rint(d) && !Double.isInfinite(d) ? Long.valueOf((long) d) : null;
  }

  /** The version the way JavaScript prints it. */
  private static String text(Op o) {
    if (o.isWhole("version")) return String.valueOf(o.num("version"));
    double d = o.dbl("version");
    if (d == Math.rint(d) && !Double.isInfinite(d)) return String.valueOf((long) d);
    return String.valueOf(d);
  }
}
