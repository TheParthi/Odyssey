public class AcceptAll implements MessageFilter {
  public boolean matches(Message m) {
    return true;
  }

  public String describe() {
    return "all messages";
  }
}
