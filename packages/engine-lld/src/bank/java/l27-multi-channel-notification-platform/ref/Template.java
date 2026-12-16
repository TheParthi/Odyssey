public class Template {
  final String event;
  final String category;
  final String text;

  Template(String event, String category, String text) {
    this.event = event;
    this.category = category;
    this.text = text;
  }

  private static boolean word(char c) {
    return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '_';
  }

  /** Replaces every {key} with its value (the same as the regex /\{(\w+)\}/g). */
  public String render(Op data) {
    StringBuilder b = new StringBuilder();
    int i = 0;
    while (i < text.length()) {
      char c = text.charAt(i);
      if (c == '{') {
        int k = i + 1;
        while (k < text.length() && word(text.charAt(k))) k++;
        if (k > i + 1 && k < text.length() && text.charAt(k) == '}') {
          String key = text.substring(i + 1, k);
          if (!data.has(key)) throw new IllegalArgumentException("Missing value for {" + key + "} in " + event);
          b.append(data.str(key));
          i = k + 1;
          continue;
        }
      }
      b.append(c);
      i++;
    }
    return b.toString();
  }
}
