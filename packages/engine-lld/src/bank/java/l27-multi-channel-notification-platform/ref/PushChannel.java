public class PushChannel implements Channel {
  public String name() {
    return "push";
  }

  public String render(String text) {
    return "[app] " + text;
  }
}
