import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Forum f = new Forum(new StandardRules());
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "user":
          out.add(f.join(o.str("id")));
          break;
        case "ask":
          out.add(f.ask(o.str("id"), o.str("user"), o.str("title"), o.strings("tags")));
          break;
        case "answer":
          out.add(f.answer(o.str("id"), o.str("question"), o.str("user")));
          break;
        case "vote":
          out.add(f.vote(o.str("user"), o.str("post"), o.num("dir")));
          break;
        case "accept":
          out.add(f.accept(o.str("question"), o.str("answer"), o.str("user")));
          break;
        case "search":
          out.add(f.search(o.str("tag")));
          break;
        case "rep":
          out.add(f.reputation(o.str("user")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
