import java.util.*;

class Solution {
    int[][] memo;
    int drops(int e, int f) {
        if (f == 0) return 0;
        if (e == 1) return f;
        if (memo[e][f] != -1) return memo[e][f];
        int best = f;
        for (int x = 1; x <= f; x++) best = Math.min(best, 1 + Math.max(drops(e - 1, x - 1), drops(e, f - x)));
        return memo[e][f] = best;
    }
    public int solve(int eggs, int floors) {
        memo = new int[eggs + 1][floors + 1];
        for (int[] r : memo) Arrays.fill(r, -1);
        return drops(eggs, floors);
    }
}
