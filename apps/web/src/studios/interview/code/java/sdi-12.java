import java.util.*;

/** Delivers at once, or keeps the message until the phone is back. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    Set<String> online = new LinkedHashSet<>(); // people whose phone is on
    Map<String, List<Object>> waiting = new LinkedHashMap<>(); // person -> messages kept for them

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String action = Json.str(request.get("action"));
      String who = Json.str(request.get("who"));
      String to = Json.str(request.get("to"));
      String words = Json.str(request.get("words"));
      List<Object> arrived = new ArrayList<>();
      if (action.equals("on")) {
        online.add(who);
        if (waiting.containsKey(who)) arrived = waiting.remove(who);
      } else if (action.equals("off")) {
        online.remove(who);
      } else {
        String message = who + ": " + words;
        if (online.contains(to)) arrived.add(message);
        else waiting.computeIfAbsent(to, k -> new ArrayList<>()).add(message);
      }
      answers.add(arrived);
    }
    return answers;
  }
}
