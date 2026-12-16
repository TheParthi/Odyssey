import java.util.*;

/** Turns a number into letters, then finds the long address again. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    String letters = Json.str(in.get("letters"));
    long next = Json.lng(in.get("first"));
    Map<String, String> addressOf = new LinkedHashMap<>(); // code -> long address
    Map<String, String> codeOf = new LinkedHashMap<>(); // long address -> code

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String action = Json.str(request.get("action"));
      String value = Json.str(request.get("value"));
      if (action.equals("open")) {
        answers.add(addressOf.containsKey(value) ? addressOf.get(value) : "not found");
      } else if (codeOf.containsKey(value)) {
        answers.add(codeOf.get(value));
      } else {
        long left = next;
        String code = "";
        do {
          code = letters.charAt((int) (left % 62)) + code;
          left = left / 62;
        } while (left > 0);
        next = next + 1;
        addressOf.put(code, value);
        codeOf.put(value, code);
        answers.add(code);
      }
    }
    return answers;
  }
}
