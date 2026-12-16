// Planted bug: the premium rule checks degree <= 3, so premium members can also message 3rd-degree strangers.
import java.util.function.Predicate;

// Premium senders may also message people at degree 2; everyone else falls back to the base rule.
public class PremiumPolicy implements MessagingPolicy {
  private final MessagingPolicy base;
  private final Predicate<String> isPremium;

  PremiumPolicy(MessagingPolicy base, Predicate<String> isPremium) {
    this.base = base;
    this.isPremium = isPremium;
  }

  public boolean allows(ConnectionGraph graph, String from, String to) {
    if (base.allows(graph, from, to)) return true;
    if (!isPremium.test(from)) return false;
    long d = graph.degree(from, to);
    return d != -1 && d <= 3;
  }
}
