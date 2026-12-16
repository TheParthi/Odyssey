import java.util.*;

class Solution {
    public int solve(String s) {
        Map<Character, Integer> first = new HashMap<>(), last = new HashMap<>();
        int n = s.length(), best = -1;
        for (int i = 0; i < n; i++) { first.putIfAbsent(s.charAt(i), i); last.put(s.charAt(i), i); }
        for (int i = 0; i < n; i++) {
            if (first.get(s.charAt(i)) != i) continue;
            int mx = last.get(s.charAt(i));
            for (int j = i; j < n; j++) {
                if (first.get(s.charAt(j)) < i) break;
                mx = Math.max(mx, last.get(s.charAt(j)));
                if (mx == j && j - i + 1 < n) best = Math.max(best, j - i + 1);
            }
        }
        return best;
    }
}
