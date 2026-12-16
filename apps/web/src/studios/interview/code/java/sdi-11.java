import java.util.*;

/** Puts a new post on the home page of every follower at once. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    long show = Json.lng(in.get("show"));
    Map<String, List<Object>> fansOf = new LinkedHashMap<>(); // person -> the people who follow them
    Map<String, List<Object>> home = new LinkedHashMap<>(); // person -> the lines on their home page
    for (Object one : Json.list(in.get("follows"))) {
      Map<String, Object> pair = Json.map(one);
      String fan = Json.str(pair.get("fan"));
      String star = Json.str(pair.get("star"));
      fansOf.computeIfAbsent(star, k -> new ArrayList<>()).add(fan);
    }

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String action = Json.str(request.get("action"));
      String who = Json.str(request.get("who"));
      String words = Json.str(request.get("words"));
      if (action.equals("post")) {
        List<Object> fans = fansOf.getOrDefault(who, new ArrayList<>());
        for (Object fan : fans) {
          List<Object> page = new ArrayList<>(home.getOrDefault((String) fan, new ArrayList<>()));
          page.add(0, who + ": " + words);
          if (page.size() > show) page.remove(page.size() - 1);
          home.put((String) fan, page);
        }
        answers.add(fans);
      } else {
        answers.add(home.getOrDefault(who, new ArrayList<>()));
      }
    }
    return answers;
  }
}
