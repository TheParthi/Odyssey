import java.util.*;

/** A hold counts only until its minute has come. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    long keep = Json.lng(in.get("keep"));
    Map<String, String> holder = new LinkedHashMap<>(); // seat -> who holds it
    Map<String, Long> until = new LinkedHashMap<>(); // seat -> when the hold is over
    Set<String> sold = new LinkedHashSet<>(); // seats that are paid

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String action = Json.str(request.get("action"));
      long minute = Json.lng(request.get("minute"));
      String who = Json.str(request.get("who"));
      String seat = Json.str(request.get("seat"));
      boolean counts = until.containsKey(seat) && minute < until.get(seat);
      if (action.equals("hold")) {
        if (sold.contains(seat) || counts) {
          answers.add("taken");
        } else {
          holder.put(seat, who);
          until.put(seat, minute + keep);
          answers.add("held");
        }
      } else if (counts && holder.get(seat).equals(who)) {
        sold.add(seat);
        holder.remove(seat);
        until.remove(seat);
        answers.add("sold");
      } else {
        answers.add("too late");
      }
    }
    return answers;
  }
}
