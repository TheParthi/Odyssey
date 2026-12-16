import java.util.*;

/** The closest box that has the film and a free place. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    TreeMap<Long, String> nearest = new TreeMap<>(); // how far -> box, the closest first
    Map<String, List<Object>> filmsIn = new LinkedHashMap<>(); // box -> its films
    Map<String, Long> free = new LinkedHashMap<>(); // box -> places left
    for (Object one : Json.list(in.get("boxes"))) {
      Map<String, Object> box = Json.map(one);
      String name = Json.str(box.get("name"));
      nearest.put(Json.lng(box.get("far")), name);
      filmsIn.put(name, Json.list(box.get("films")));
      free.put(name, Json.lng(box.get("room")));
    }
    Map<String, String> watching = new LinkedHashMap<>(); // person -> the box they watch from

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String action = Json.str(request.get("action"));
      String who = Json.str(request.get("who"));
      String film = Json.str(request.get("film"));
      String from = "main store";
      if (action.equals("play")) {
        for (String box : nearest.values()) {
          if (filmsIn.get(box).contains(film) && free.get(box) > 0) {
            from = box;
            break;
          }
        }
        if (free.containsKey(from)) free.put(from, free.get(from) - 1);
        watching.put(who, from);
      } else {
        from = watching.remove(who);
        if (free.containsKey(from)) free.put(from, free.get(from) + 1);
      }
      answers.add(from);
    }
    return answers;
  }
}
