import java.util.*;

/** Looks at every free driver and keeps the nearest. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    Map<String, long[]> placeOf = new TreeMap<>(); // driver -> where they are, in the order of the alphabet
    Set<String> busy = new LinkedHashSet<>(); // drivers on a trip

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String action = Json.str(request.get("action"));
      String who = Json.str(request.get("who"));
      long x = Json.lng(request.get("x"));
      long y = Json.lng(request.get("y"));
      if (!action.equals("ride")) {
        placeOf.put(who, new long[] {x, y});
        if (action.equals("done")) busy.remove(who);
        answers.add("noted");
        continue;
      }
      String best = "nobody";
      long shortest = -1;
      for (String driver : placeOf.keySet()) {
        if (busy.contains(driver)) continue;
        long[] place = placeOf.get(driver);
        long way = Math.abs(place[0] - x) + Math.abs(place[1] - y);
        if (shortest == -1 || way < shortest) {
          best = driver;
          shortest = way;
        }
      }
      if (!best.equals("nobody")) busy.add(best);
      answers.add(best);
    }
    return answers;
  }
}
