import java.util.*;

class Solution {
    public boolean solve(String[] sentence1, String[] sentence2, String[][] similarPairs) {
        if (sentence1.length != sentence2.length) return false;
        Map<String, List<String>> adj = new HashMap<>();
        for (String[] p : similarPairs) {
            adj.computeIfAbsent(p[0], z -> new ArrayList<>()).add(p[1]);
            adj.computeIfAbsent(p[1], z -> new ArrayList<>()).add(p[0]);
        }
        for (int i = 0; i < sentence1.length; i++) {
            Set<String> seen = new HashSet<>();
            seen.add(sentence1[i]);
            ArrayDeque<String> queue = new ArrayDeque<>();
            queue.add(sentence1[i]);
            while (!queue.isEmpty() && !seen.contains(sentence2[i])) {
                String w = queue.poll();
                for (String y : adj.getOrDefault(w, Collections.emptyList())) if (seen.add(y)) queue.add(y);
            }
            if (!seen.contains(sentence2[i])) return false;
        }
        return true;
    }
}
