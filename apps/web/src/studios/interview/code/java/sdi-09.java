import java.util.*;

/** Writes the best words under every beginning before anyone asks. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    long show = Json.lng(in.get("show"));
    Map<String, Long> times = new TreeMap<>(); // word -> how often it was searched
    for (Object one : Json.list(in.get("words"))) {
      Map<String, Object> entry = Json.map(one);
      times.put(Json.str(entry.get("word")), Json.lng(entry.get("times")));
    }
    List<String> ordered = new ArrayList<>(times.keySet());
    // Already in the order of the alphabet; sorting leaves equal words as they are.
    ordered.sort((a, b) -> Long.compare(times.get(b), times.get(a)));
    Map<String, List<Object>> best = new LinkedHashMap<>(); // beginning -> its best words
    for (String word : ordered) {
      for (int end = 1; end <= word.length(); end++) {
        List<Object> found = best.computeIfAbsent(word.substring(0, end), k -> new ArrayList<>());
        if (found.size() < show) found.add(word);
      }
    }

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String typed = Json.str(request.get("typed"));
      answers.add(best.getOrDefault(typed, new ArrayList<>()));
    }
    return answers;
  }
}
