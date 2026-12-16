import java.util.*;

class Solution {
    public int solve(int[][] students) {
        Map<Integer, Set<Integer>> benches = new HashMap<>();
        for (int[] s : students) benches.computeIfAbsent(s[1], x -> new HashSet<>()).add(s[0]);
        int best = 0;
        for (Set<Integer> g : benches.values()) best = Math.max(best, g.size());
        return best;
    }
}
