// Planted bug: # requires at least one more level, so 'sensors/#' does not match 'sensors' itself.
import java.util.ArrayList;
import java.util.Map;
import java.util.TreeSet;

/** sd-042 MQTT topic wildcards: + matches one level, # matches the rest (including the parent). */
public final class Solution {
  static String[] validate(String filter) {
    String[] levels = filter.split("/", -1);
    for (int i = 0; i < levels.length; i++) {
      String l = levels[i];
      if (l.contains("#") && (!l.equals("#") || i != levels.length - 1)) throw new IllegalArgumentException("Invalid filter " + filter + ": # must be a whole, final level");
      if (l.contains("+") && !l.equals("+")) throw new IllegalArgumentException("Invalid filter " + filter + ": + must be a whole level");
    }
    return levels;
  }

  static boolean matches(String[] filter, String[] topic) {
    for (int i = 0; i < filter.length; i++) {
      String f = filter[i];
      if (i >= topic.length) return false;
      if (f.equals("#")) return true;
      if (!f.equals("+") && !f.equals(topic[i])) return false;
    }
    return filter.length == topic.length;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    String topicText = Json.str(in.get("topic"));
    if (topicText.isEmpty() || topicText.contains("+") || topicText.contains("#")) throw new IllegalArgumentException("A published topic must be non-empty and contain no wildcards");
    String[] topic = topicText.split("/", -1);
    TreeSet<String> out = new TreeSet<>();
    for (Object o : Json.list(in.get("subscriptions"))) {
      Map<String, Object> s = Json.map(o);
      if (matches(validate(Json.str(s.get("filter"))), topic)) out.add(Json.str(s.get("client")));
    }
    return new ArrayList<Object>(out);
  }
}
