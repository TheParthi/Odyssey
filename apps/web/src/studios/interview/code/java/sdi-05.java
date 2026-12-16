import java.util.*;

/** Looks only in the person's map square and the eight around it. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    long square = Json.lng(in.get("square"));
    Map<String, List<Map<String, Object>>> inSquare = new LinkedHashMap<>(); // "2,0" -> the places in that square
    for (Object one : Json.list(in.get("places"))) {
      Map<String, Object> place = Json.map(one);
      long x = Json.lng(place.get("x"));
      long y = Json.lng(place.get("y"));
      String key = (x / square) + "," + (y / square);
      inSquare.computeIfAbsent(key, k -> new ArrayList<>()).add(place);
    }

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      long x = Json.lng(request.get("x"));
      long y = Json.lng(request.get("y"));
      long far = Json.lng(request.get("far"));
      TreeMap<Long, TreeSet<String>> near = new TreeMap<>(); // distance -> names, both in order
      for (long c = x / square - 1; c <= x / square + 1; c++) {
        for (long r = y / square - 1; r <= y / square + 1; r++) {
          for (Map<String, Object> place : inSquare.getOrDefault(c + "," + r, new ArrayList<>())) {
            long across = Json.lng(place.get("x")) - x;
            long down = Json.lng(place.get("y")) - y;
            long way = across * across + down * down;
            if (way <= far * far) near.computeIfAbsent(way, k -> new TreeSet<>()).add(Json.str(place.get("name")));
          }
        }
      }
      List<Object> names = new ArrayList<>();
      for (TreeSet<String> group : near.values()) names.addAll(group);
      answers.add(names);
    }
    return answers;
  }
}
