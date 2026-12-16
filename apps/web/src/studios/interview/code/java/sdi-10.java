import java.util.*;

/** Writes a comment, then everything under it, then the next one. */
public final class Solution {
  static void write(String parent, int level, List<Object> page, Map<String, String> wordsOf, Map<String, List<String>> repliesTo) {
    for (String reply : repliesTo.get(parent)) {
      page.add("-".repeat(level) + wordsOf.get(reply));
      write(reply, level + 1, page, wordsOf, repliesTo);
    }
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    Map<String, String> wordsOf = new LinkedHashMap<>(); // comment -> what it says
    Map<String, List<String>> repliesTo = new LinkedHashMap<>(); // comment -> its direct replies
    repliesTo.put("", new ArrayList<>());

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String name = Json.str(request.get("name"));
      String under = Json.str(request.get("under"));
      String words = Json.str(request.get("words"));
      wordsOf.put(name, words);
      repliesTo.put(name, new ArrayList<>());
      repliesTo.get(under).add(name);
      List<Object> page = new ArrayList<>();
      write("", 0, page, wordsOf, repliesTo);
      answers.add(page);
    }
    return answers;
  }
}
