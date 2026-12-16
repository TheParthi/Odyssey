import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Network {
  private final MessagingPolicy messaging;
  private final SuggestionStrategy suggestions;
  private final Map<String, Member> members = new LinkedHashMap<>();
  private final ConnectionGraph graph = new ConnectionGraph();

  Network(MessagingPolicy messaging, SuggestionStrategy suggestions) {
    this.messaging = messaging;
    this.suggestions = suggestions;
  }

  static String ordinal(long d) {
    return d == 1 ? "1st" : d == 2 ? "2nd" : d == 3 ? "3rd" : d + "th";
  }

  String join(String id, List<String> skills, boolean premium) {
    if (members.containsKey(id)) throw new IllegalArgumentException("Duplicate member " + id);
    members.put(id, new Member(id, skills, premium));
    graph.add(id);
    return id + " joined" + (skills.size() > 0 ? " (" + String.join(", ", skills) + ")" : "") + (premium ? " [premium]" : "");
  }

  String request(String from, String to) {
    member(from);
    member(to);
    if (from.equals(to)) return "refused: cannot connect to yourself";
    if (graph.connected(from, to)) return "refused: " + from + " and " + to + " are already connected";
    if (graph.hasRequest(from, to)) return "refused: request to " + to + " already pending";
    // Two people who ask each other are simply connected.
    if (graph.hasRequest(to, from)) {
      graph.connect(from, to);
      return from + " and " + to + " are connected (mutual requests)";
    }
    graph.request(from, to);
    return from + " → " + to + ": request sent";
  }

  String accept(String from, String to) {
    member(from);
    member(to);
    if (!graph.hasRequest(from, to)) return "refused: no request from " + from + " to " + to;
    graph.connect(from, to);
    return from + " and " + to + " are connected";
  }

  String degree(String from, String to) {
    member(from);
    member(to);
    long d = graph.degree(from, to);
    return from + " → " + to + ": " + (d < 0 ? "not connected" : ordinal(d));
  }

  String suggest(String user) {
    member(user);
    List<Suggestion> list = suggestions.suggest(graph, user, new ArrayList<>(members.keySet()));
    if (list.isEmpty()) return "no suggestions for " + user;
    List<String> parts = new ArrayList<>();
    for (Suggestion s : list) parts.add(s.member + " (" + s.mutual + " mutual)");
    return user + " may know: " + String.join(", ", parts);
  }

  String message(String from, String to, String text) {
    member(from);
    member(to);
    if (!messaging.allows(graph, from, to)) return "refused: " + from + " and " + to + " are not connected";
    return from + " → " + to + ": " + text;
  }

  String endorse(String by, String user, String skill) {
    member(by);
    Member m = member(user);
    if (!graph.connected(by, user)) return "refused: only connections can endorse " + user;
    if (!m.skills.contains(skill)) return "refused: " + user + " does not list " + skill;
    if (m.endorsedBy(skill, by)) return "refused: " + by + " already endorsed " + user + " for " + skill;
    long n = m.endorse(skill, by);
    if (n < 0) n = 0;
    return by + " endorsed " + user + " for " + skill + " (" + n + ")";
  }

  String profile(String user) {
    Member m = member(user);
    int n = graph.neighbours(user).size();
    return user + ": " + n + " connection" + (n == 1 ? "" : "s") + "; " + m.skillLine();
  }

  /** True when the member exists and is premium. */
  boolean isPremium(String id) {
    Member m = members.get(id);
    return m != null && m.premium;
  }

  Member member(String id) {
    Member m = members.get(id);
    if (m == null) throw new IllegalArgumentException("Unknown member " + id);
    return m;
  }
}
