import java.util.*;

/** Rings once for each busy time that lasts too long. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    long above = Json.lng(in.get("above"));
    long minutes = Json.lng(in.get("minutes"));
    Map<String, Long> since = new LinkedHashMap<>(); // computer -> when its busy time began
    Set<String> told = new LinkedHashSet<>(); // computers Ana already knows about

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String computer = Json.str(request.get("computer"));
      long minute = Json.lng(request.get("minute"));
      long busy = Json.lng(request.get("busy"));
      if (busy <= above) {
        since.remove(computer);
        told.remove(computer);
        answers.add("fine");
        continue;
      }
      if (!since.containsKey(computer)) since.put(computer, minute);
      long lasted = minute - since.get(computer);
      if (lasted < minutes) {
        answers.add("watch");
      } else if (told.contains(computer)) {
        answers.add("told");
      } else {
        told.add(computer);
        answers.add("alarm");
      }
    }
    return answers;
  }
}
