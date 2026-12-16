import java.util.*;

class Solution {
    public String[][] solve(String[] words) {
        Map<Character, List<String>> byFirst = new HashMap<>();
        for (String w : words) byFirst.computeIfAbsent(w.charAt(0), x -> new ArrayList<>()).add(w);
        List<String[]> found = new ArrayList<>();
        List<String> none = new ArrayList<>();
        for (String top : words)
            for (String left : byFirst.getOrDefault(top.charAt(0), none)) {
                if (left.equals(top)) continue;
                for (String right : byFirst.getOrDefault(top.charAt(3), none)) {
                    if (right.equals(top) || right.equals(left)) continue;
                    for (String bottom : byFirst.getOrDefault(left.charAt(3), none))
                        if (!bottom.equals(top) && !bottom.equals(left) && !bottom.equals(right) && bottom.charAt(3) == right.charAt(3))
                            found.add(new String[] { top, left, right, bottom });
                }
            }
        found.sort((p, q) -> String.join(" ", p).compareTo(String.join(" ", q)));
        return found.toArray(new String[0][]);
    }
}
