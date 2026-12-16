import java.util.*;

/** Keeps each text with the minute it runs out. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    Map<String, String> texts = new LinkedHashMap<>(); // code -> text
    Map<String, Long> ends = new LinkedHashMap<>(); // code -> the minute it runs out, or -1 for never

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String action = Json.str(request.get("action"));
      long minute = Json.lng(request.get("minute"));
      String value = Json.str(request.get("value"));
      long keep = Json.lng(request.get("keep"));
      if (action.equals("save")) {
        String code = "p" + (texts.size() + 1);
        texts.put(code, value);
        ends.put(code, keep == 0 ? -1L : minute + keep);
        answers.add(code);
      } else if (texts.containsKey(value) && (ends.get(value) == -1 || minute < ends.get(value))) {
        answers.add(texts.get(value));
      } else {
        answers.add("gone");
      }
    }
    return answers;
  }
}
