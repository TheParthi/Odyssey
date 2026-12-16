import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Library lib = new Library();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "addBook":
          out.add(lib.addBook(o.str("isbn"), o.str("title"), o.num("copies")));
          break;
        case "join":
          out.add(lib.join(o.str("member"), o.has("type") ? o.str("type") : "basic"));
          break;
        case "borrow":
          out.add(lib.borrow(o.str("member"), o.str("isbn"), o.num("day")));
          break;
        case "return":
          out.add(lib.giveBack(o.str("copy"), o.num("day")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
