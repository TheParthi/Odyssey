import java.util.*;

class Solution {
    public int solve(int n, int[][] restrictions, int[] diff) {
        List<int[]> caps = new ArrayList<>();
        caps.add(new int[] {0, 0});
        for (int[] r : restrictions) caps.add(r);
        long best = 0;
        for (int i = 0; i < n; i++) {
            long high = Long.MAX_VALUE;
            for (int[] cp : caps) {
                long reach = cp[1];
                for (int s = Math.min(cp[0], i); s < Math.max(cp[0], i); s++) reach += diff[s];
                high = Math.min(high, reach);
            }
            best = Math.max(best, high);
        }
        return (int) best;
    }
}
