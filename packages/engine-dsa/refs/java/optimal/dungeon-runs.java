import java.util.*;

class Solution {
    public int solve(int hp, int[] damage, int[] requirement) {
        int n = damage.length;
        long[] pre = new long[n + 1];
        for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + damage[i];
        long total = 0;
        for (int i = 0; i < n; i++) {
            long need = pre[i + 1] + requirement[i] - (long) hp;
            int lo = 0, hi = i + 1;
            while (lo < hi) {
                int mid = (lo + hi) >> 1;
                if (pre[mid] >= need) hi = mid; else lo = mid + 1;
            }
            total += i + 1 - lo;
        }
        return (int) total;
    }
}
