import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class NotificationService {
  private final Map<String, Template> templates = new HashMap<>();
  private final Map<String, UserProfile> users = new HashMap<>();
  private final Map<String, Seen> seen = new HashMap<>();
  private final List<Deferred> deferred = new ArrayList<>();
  private long count = 0;
  private final ChannelRegistry registry;
  private final List<SendRule> rules;
  private final Map<String, RoutingStrategy> routing;

  NotificationService(ChannelRegistry registry, List<SendRule> rules, Map<String, RoutingStrategy> routing) {
    this.registry = registry;
    this.rules = rules;
    this.routing = routing;
  }

  ChannelRegistry registry() {
    return registry;
  }

  static String clock(long at) {
    long m = at % UserProfile.DAY;
    return "day " + Math.floorDiv(at, UserProfile.DAY) + " " + pad(m / 60) + ":" + pad(m % 60);
  }

  static String pad(long v) {
    String s = String.valueOf(v);
    return s.length() < 2 ? "0" + s : s;
  }

  public String addTemplate(Template tpl) {
    templates.put(tpl.event, tpl);
    return "template " + tpl.event + " (" + tpl.category + ")";
  }

  public String addUser(UserProfile u) {
    if (u.optOut.contains(Notification.SECURITY)) throw new IllegalArgumentException("Security messages cannot be opted out");
    for (String c : u.channels) registry.get(c);
    users.put(u.id, u);
    String quiet = u.quiet == null ? "no quiet hours" : "quiet " + pad(u.quiet[0]) + ":00–" + pad(u.quiet[1]) + ":00";
    String out = u.optOut.isEmpty() ? "" : "; opted out of " + String.join(", ", u.optOut);
    return u.id + ": " + String.join(" > ", u.channels) + "; " + quiet + out;
  }

  public String send(String key, String userId, String event, Op data, long at) {
    UserProfile user = users.get(userId);
    if (user == null) throw new IllegalArgumentException("Unknown user " + userId);
    Template tpl = templates.get(event);
    if (tpl == null) throw new IllegalArgumentException("Unknown template " + event);
    String text = tpl.render(data);
    Seen earlier = seen.get(key);
    if (earlier != null && at - earlier.at <= 60) return "duplicate of " + earlier.id + " (ignored)";
    count += 1;
    Notification n = new Notification("N" + count, user, tpl.category, text, at);
    seen.put(key, new Seen(n.id, at));
    for (SendRule rule : rules) {
      Verdict v = rule.check(n);
      if (v == null) continue;
      if (v.isDrop()) return n.id + " dropped: " + v.drop;
      for (SendRule r : rules) r.accepted(n);
      deferred.add(new Deferred(n, v.deferUntil));
      return n.id + " deferred to " + clock(v.deferUntil);
    }
    for (SendRule r : rules) r.accepted(n);
    return deliver(n);
  }

  public String tick(long at) {
    List<Deferred> due = new ArrayList<>();
    for (Deferred d : deferred) if (d.until <= at) due.add(d);
    due.sort((a, b) -> {
      if (a.until != b.until) return Long.compare(a.until, b.until);
      return Long.compare(Long.parseLong(a.n.id.substring(1)), Long.parseLong(b.n.id.substring(1)));
    });
    for (Deferred d : due) deferred.remove(d);
    if (due.isEmpty()) return "nothing due";
    List<String> parts = new ArrayList<>();
    for (Deferred d : due) parts.add(deliver(d.n));
    return String.join(" | ", parts);
  }

  private String deliver(Notification n) {
    RoutingStrategy strategy = routing.get(n.category);
    if (strategy == null) throw new IllegalArgumentException("Unknown category " + n.category);
    List<Channel> channels = strategy.route(n.user, registry);
    if (channels.isEmpty()) return n.id + " failed: no channel reachable";
    List<String> names = new ArrayList<>();
    for (Channel c : channels) names.add(c.name());
    return n.id + " sent via " + String.join(", ", names) + " — " + channels.get(0).render(n.text);
  }
}
