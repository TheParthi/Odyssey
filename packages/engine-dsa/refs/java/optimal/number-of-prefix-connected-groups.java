import java.util.*;

class Solution {
    public int solve(String[] words, int k) {
        Map<String, Integer> count = new HashMap<>();
        for (String w : words) {
            if (w.length() < k) continue;
            count.merge(w.substring(0, k), 1, Integer::sum);
        }
        int groups = 0;
        for (int c : count.values()) if (c >= 2) groups++;
        return groups;
    }
}
