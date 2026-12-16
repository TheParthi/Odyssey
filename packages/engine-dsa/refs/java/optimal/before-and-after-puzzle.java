import java.util.*;

class Solution {
    public String[] solve(String[] phrases) {
        Map<String, List<Integer>> byFirst = new HashMap<>();
        for (int j = 0; j < phrases.length; j++) {
            int sp = phrases[j].indexOf(' ');
            String head = sp < 0 ? phrases[j] : phrases[j].substring(0, sp);
            byFirst.computeIfAbsent(head, x -> new ArrayList<>()).add(j);
        }
        TreeSet<String> found = new TreeSet<>();
        for (int i = 0; i < phrases.length; i++) {
            String tail = phrases[i].substring(phrases[i].lastIndexOf(' ') + 1);
            for (int j : byFirst.getOrDefault(tail, Collections.emptyList())) {
                if (j != i) found.add(phrases[i] + phrases[j].substring(tail.length()));
            }
        }
        return found.toArray(new String[0]);
    }
}
