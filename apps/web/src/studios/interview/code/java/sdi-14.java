import java.util.*;

/** Goes down at once, and up one size at a time. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    List<String> names = new ArrayList<>(); // the sizes, the smallest first
    List<Long> needed = new ArrayList<>(); // the speed each one needs
    for (Object one : Json.list(in.get("sizes"))) {
      Map<String, Object> entry = Json.map(one);
      names.add(Json.str(entry.get("name")));
      needed.add(Json.lng(entry.get("needs")));
    }
    int at = 0; // the place of the size we are at

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      long speed = Json.lng(request.get("speed"));
      int fits = 0;
      while (fits + 1 < names.size() && needed.get(fits + 1) <= speed) fits++;
      if (fits < at) at = fits;
      else if (fits > at) at++;
      answers.add(names.get(at));
    }
    return answers;
  }
}
