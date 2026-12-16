import java.util.*;

class Solution {
    public int solve(String s) {
        int n = s.length();
        int[] days = new int[n];
        int m = 0;
        for (int d = 1; d <= n; d++) if (s.charAt(d - 1) == '1') days[m++] = d;
        int lo = 0, hi = m;
        while (lo < hi) {
            int k = (lo + hi + 1) / 2;
            int start = m - k;
            boolean ok = true;
            for (int j = 0; j < k; j++) if (days[start + j] < 2 * (j + 1)) ok = false;
            if (ok) lo = k; else hi = k - 1;
        }
        long cost = (long) n * (n + 1) / 2;
        for (int j = m - lo; j < m; j++) cost -= days[j];
        return (int) cost;
    }
}
