import java.util.*;

/** Works out the new tokens only when a customer asks. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    long most = Json.lng(in.get("most"));
    long every = Json.lng(in.get("every"));
    Map<String, Long> tokens = new LinkedHashMap<>(); // customer -> tokens left
    Map<String, Long> looked = new LinkedHashMap<>(); // customer -> the second we last looked

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String who = Json.str(request.get("who"));
      long second = Json.lng(request.get("second"));
      long left = most;
      if (tokens.containsKey(who)) {
        long given = second / every - looked.get(who) / every;
        left = Math.min(most, tokens.get(who) + given);
      }
      boolean allowed = left > 0;
      if (allowed) left = left - 1;
      tokens.put(who, left);
      looked.put(who, second);
      answers.add(allowed);
    }
    return answers;
  }
}
