import java.util.*;

class Solution {
    String target; String[] words; int[] costs; Map<Integer, Long> memo = new HashMap<>();
    long cheapest(int i) {
        if (i == target.length()) return 0;
        Long got = memo.get(i);
        if (got != null) return got;
        long best = -1;
        for (int w = 0; w < words.length; w++) {
            if (target.startsWith(words[w], i)) {
                long rest = cheapest(i + words[w].length());
                if (rest != -1 && (best == -1 || costs[w] + rest < best)) best = costs[w] + rest;
            }
        }
        memo.put(i, best);
        return best;
    }
    public int solve(String target, String[] words, int[] costs) { this.target = target; this.words = words; this.costs = costs; return (int) cheapest(0); }
}
