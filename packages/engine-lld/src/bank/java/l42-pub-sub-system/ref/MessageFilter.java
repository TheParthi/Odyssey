/** Decides which messages a subscription receives. */
public interface MessageFilter {
  boolean matches(Message m);
  String describe();
}
