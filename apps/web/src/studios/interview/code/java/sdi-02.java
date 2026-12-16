import java.util.*;

/** Every failed try costs one wait, and the waits grow. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    long firstWait = Json.lng(in.get("firstWait"));
    long longestWait = Json.lng(in.get("longestWait"));
    long tries = Json.lng(in.get("tries"));

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      long time = Json.lng(request.get("second"));
      long fails = Json.lng(request.get("fails"));
      if (fails >= tries) {
        answers.add(-1L);
        continue;
      }
      long wait = firstWait;
      for (long failed = 1; failed <= fails; failed++) {
        time += wait;
        wait = Math.min(wait * 2, longestWait);
      }
      answers.add(time);
    }
    return answers;
  }
}
