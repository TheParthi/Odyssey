import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    SocialNetwork n = new SocialNetwork();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "join":
          out.add(n.join(o.str("user")));
          break;
        case "request":
          out.add(n.request(o.str("from"), o.str("to")));
          break;
        case "accept":
          out.add(n.accept(o.str("user"), o.str("from")));
          break;
        case "unfriend":
          out.add(n.unfriend(o.str("user"), o.str("other")));
          break;
        case "block":
          out.add(n.block(o.str("user"), o.str("other")));
          break;
        case "post":
          out.add(n.post(o.str("user"), o.str("text"), o.str("audience"), o.num("at"), o.isWhole("at")));
          break;
        case "close":
          out.add(n.addCloseFriend(o.str("user"), o.str("friend")));
          break;
        case "like":
          out.add(n.like(o.str("user"), o.str("post")));
          break;
        case "comment":
          out.add(n.comment(o.str("user"), o.str("post"), o.str("text")));
          break;
        case "comments":
          out.add(n.comments(o.str("viewer"), o.str("post")));
          break;
        case "profile":
          out.add(n.profile(o.str("viewer"), o.str("user")));
          break;
        case "feed":
          out.add(n.feed(o.str("user"), o.num("limit"), o.isWhole("limit")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
