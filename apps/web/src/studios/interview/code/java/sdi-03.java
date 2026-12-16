import java.util.*;

/** Moves a person's place past the letters they had not seen yet. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    String text = Json.str(in.get("start"));
    List<Integer> spots = new ArrayList<>(); // where each change really went in
    List<Integer> lengths = new ArrayList<>(); // how many letters it added

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      int seen = (int) Json.lng(request.get("seen"));
      int spot = (int) Json.lng(request.get("place"));
      String add = Json.str(request.get("add"));
      for (int i = seen; i < spots.size(); i++) {
        if (spots.get(i) <= spot) spot += lengths.get(i);
      }
      text = text.substring(0, spot) + add + text.substring(spot);
      spots.add(spot);
      lengths.add(add.length());
      answers.add(text);
    }
    return answers;
  }
}
