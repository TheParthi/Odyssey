import java.util.*;

/** Always goes on from the place that is quickest to reach. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    Map<String, Map<String, Long>> from = new LinkedHashMap<>(); // place -> where its roads go, and the minutes
    for (Object one : Json.list(in.get("roads"))) {
      Map<String, Object> road = Json.map(one);
      String a = Json.str(road.get("a"));
      String b = Json.str(road.get("b"));
      long minutes = Json.lng(road.get("minutes"));
      from.computeIfAbsent(a, k -> new LinkedHashMap<>()).merge(b, minutes, Math::min);
      from.computeIfAbsent(b, k -> new LinkedHashMap<>()).merge(a, minutes, Math::min);
    }

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String start = Json.str(request.get("start"));
      String finish = Json.str(request.get("finish"));
      Map<String, Long> time = new LinkedHashMap<>(); // the best time known for each place
      time.put(start, 0L);
      Set<String> finished = new LinkedHashSet<>();
      long answer = -1;
      while (answer == -1) {
        String place = null;
        for (String name : time.keySet()) {
          if (!finished.contains(name) && (place == null || time.get(name) < time.get(place))) place = name;
        }
        if (place == null) break;
        if (place.equals(finish)) answer = time.get(place);
        finished.add(place);
        for (Map.Entry<String, Long> road : from.getOrDefault(place, new LinkedHashMap<>()).entrySet()) {
          long arrive = time.get(place) + road.getValue();
          if (!time.containsKey(road.getKey()) || arrive < time.get(road.getKey())) time.put(road.getKey(), arrive);
        }
      }
      answers.add(answer);
    }
    return answers;
  }
}
