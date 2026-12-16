import java.util.*;

class Solution {
    public int[] solve(int[] heroes, int[] monsters, int[] coins) {
        int m = monsters.length;
        Integer[] order = new Integer[m];
        for (int j = 0; j < m; j++) order[j] = j;
        Arrays.sort(order, (a, b) -> Integer.compare(monsters[a], monsters[b]));
        int[] power = new int[m];
        long[] pre = new long[m + 1];
        for (int k = 0; k < m; k++) { power[k] = monsters[order[k]]; pre[k + 1] = pre[k] + coins[order[k]]; }
        int[] ans = new int[heroes.length];
        for (int t = 0; t < heroes.length; t++) {
            int h = heroes[t], lo = 0, hi = m;
            while (lo < hi) {
                int mid = (lo + hi) / 2;
                if (power[mid] <= h) lo = mid + 1; else hi = mid;
            }
            ans[t] = (int) pre[lo];
        }
        return ans;
    }
}
