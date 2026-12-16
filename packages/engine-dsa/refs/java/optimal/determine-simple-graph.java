import java.util.*;

class Solution {
    public boolean solve(int[] degrees) {
        int n = degrees.length;
        int[] d = degrees.clone();
        Arrays.sort(d);
        for (int i = 0; i < n / 2; i++) {
            int t = d[i];
            d[i] = d[n - 1 - i];
            d[n - 1 - i] = t;
        }
        long[] pre = new long[n + 1];
        for (int k = 0; k < n; k++) pre[k + 1] = pre[k] + d[k];
        if (pre[n] % 2 == 1) return false;
        int j = n;
        for (int k = 1; k <= n; k++) {
            while (j > 0 && d[j - 1] < k) j--;
            long kk = k;
            long rhs = kk * (kk - 1) + kk * Math.max(0, j - k) + pre[n] - pre[Math.max(j, k)];
            if (pre[k] > rhs) return false;
        }
        return true;
    }
}
