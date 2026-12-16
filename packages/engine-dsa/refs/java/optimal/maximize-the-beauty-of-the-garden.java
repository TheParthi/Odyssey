import java.util.*;

class Solution {
    public int solve(int[] flowers) {
        Map<Integer, Integer> first = new HashMap<>();
        int pos = 0, best = Integer.MIN_VALUE;
        for (int v : flowers) {
            if (first.containsKey(v)) best = Math.max(best, 2 * v + pos - first.get(v));
            else first.put(v, pos + Math.max(v, 0));
            pos += Math.max(v, 0);
        }
        return best;
    }
}
