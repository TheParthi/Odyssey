import java.util.*;

class Solution {
    public String[][] solve(String[] words) {
        List<String[]> found = new ArrayList<>();
        for (String top : words) {
            for (String left : words) {
                for (String right : words) {
                    for (String bottom : words) {
                        Set<String> four = new HashSet<>(Arrays.asList(top, left, right, bottom));
                        if (four.size() == 4
                                && top.charAt(0) == left.charAt(0)
                                && top.charAt(3) == right.charAt(0)
                                && left.charAt(3) == bottom.charAt(0)
                                && right.charAt(3) == bottom.charAt(3)) {
                            found.add(new String[] { top, left, right, bottom });
                        }
                    }
                }
            }
        }
        found.sort(Comparator.comparing(q -> String.join(" ", q)));
        return found.toArray(new String[0][]);
    }
}
