import java.util.*;

/** Counts the plays, then puts the songs in order. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    long top = Json.lng(in.get("top"));
    Map<String, Long> plays = new TreeMap<>(); // song -> number of plays

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String song = Json.str(request.get("song"));
      plays.put(song, plays.getOrDefault(song, 0L) + 1);
      List<String> songs = new ArrayList<>(plays.keySet());
      // The map keeps the songs in the order of the alphabet, and sorting leaves equal songs as they are.
      songs.sort((a, b) -> Long.compare(plays.get(b), plays.get(a)));
      List<Object> chart = new ArrayList<>();
      for (String name : songs) {
        if (chart.size() < top) chart.add(name);
      }
      answers.add(chart);
    }
    return answers;
  }
}
