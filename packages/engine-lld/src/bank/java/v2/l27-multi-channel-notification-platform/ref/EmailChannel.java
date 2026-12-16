public class EmailChannel implements Channel {
  public String name() {
    return "email";
  }

  public String render(String text) {
    return text;
  }
}
