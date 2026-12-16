import java.util.ArrayList;
import java.util.List;

public class MutualConnections implements SuggestionStrategy {
  public List<Suggestion> suggest(ConnectionGraph graph, String user, List<String> everyone) {
    List<Suggestion> out = new ArrayList<>();
    for (String x : everyone) {
      if (x.equals(user) || graph.connected(user, x)) continue;
      long n = graph.mutual(user, x);
      if (n > 0) out.add(new Suggestion(x, n));
    }
    out.sort((a, b) -> {
      if (a.mutual != b.mutual) return b.mutual < a.mutual ? -1 : 1;
      return a.member.compareTo(b.member);
    });
    return out;
  }
}
