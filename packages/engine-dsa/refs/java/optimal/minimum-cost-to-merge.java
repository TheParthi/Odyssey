import java.util.*;

class Solution {
    public int solve(int[][] lists) {
        int k = lists.length;
        int full = (1 << k) - 1;
        int[] size = new int[full + 1];
        long[] mid = new long[full + 1];
        long[] dp = new long[full + 1];
        Arrays.fill(dp, Long.MAX_VALUE);
        for (int s = 1; s <= full; s++) {
            List<Integer> all = new ArrayList<>();
            for (int i = 0; i < k; i++) if (((s >> i) & 1) == 1) for (int x : lists[i]) all.add(x);
            Collections.sort(all);
            size[s] = all.size();
            mid[s] = all.get((all.size() - 1) >> 1);
            if ((s & (s - 1)) == 0) { dp[s] = 0; continue; }
            for (int a = (s - 1) & s; a > 0; a = (a - 1) & s) {
                int b = s ^ a;
                if (a < b) continue;
                dp[s] = Math.min(dp[s], dp[a] + dp[b] + size[s] + Math.abs(mid[a] - mid[b]));
            }
        }
        return (int) dp[full];
    }
}
