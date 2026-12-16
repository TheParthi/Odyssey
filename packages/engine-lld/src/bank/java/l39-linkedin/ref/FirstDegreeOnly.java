public class FirstDegreeOnly implements MessagingPolicy {
  public boolean allows(ConnectionGraph graph, String from, String to) {
    return graph.connected(from, to);
  }
}
