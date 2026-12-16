public class AttributeFilter implements MessageFilter {
  private final String key;
  private final Object value;

  AttributeFilter(String key, Object value) {
    this.key = key;
    this.value = value;
  }

  public boolean matches(Message m) {
    Object v = m.attr(key);
    return v != null && v.equals(value);
  }

  public String describe() {
    return "only " + condition();
  }

  /** The key=value this filter checks. */
  String condition() {
    return key + "=" + String.valueOf(value);
  }
}
