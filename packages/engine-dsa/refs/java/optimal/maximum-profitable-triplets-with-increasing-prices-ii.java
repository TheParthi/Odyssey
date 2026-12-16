import java.util.*;

class Solution {
    public int solve(int[] prices, int[] profits) {
        int n = prices.length, m = 0;
        for (int p : prices) m = Math.max(m, p);
        int[] lt = new int[m + 1], rt = new int[m + 1], bl = new int[n], br = new int[n];
        for (int i = 0; i < n; i++) {
            int got = 0;
            for (int j = prices[i] - 1; j > 0; j -= j & -j) got = Math.max(got, lt[j]);
            bl[i] = got;
            for (int j = prices[i]; j <= m; j += j & -j) lt[j] = Math.max(lt[j], profits[i]);
        }
        for (int i = n - 1; i >= 0; i--) {
            int q = m + 1 - prices[i], got = 0;
            for (int j = q - 1; j > 0; j -= j & -j) got = Math.max(got, rt[j]);
            br[i] = got;
            for (int j = q; j <= m; j += j & -j) rt[j] = Math.max(rt[j], profits[i]);
        }
        int ans = -1;
        for (int i = 0; i < n; i++) if (bl[i] > 0 && br[i] > 0) ans = Math.max(ans, bl[i] + profits[i] + br[i]);
        return ans;
    }
}
