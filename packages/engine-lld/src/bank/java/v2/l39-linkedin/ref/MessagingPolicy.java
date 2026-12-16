public interface MessagingPolicy {
  boolean allows(ConnectionGraph graph, String from, String to);
}
