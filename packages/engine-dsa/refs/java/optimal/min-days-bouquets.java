import java.util.*;

class Solution {
    public int solve(int[] bloom, int k, int m) {
        if ((long) m * k > bloom.length) return -1;
        int lo = Integer.MAX_VALUE, hi = Integer.MIN_VALUE;
        for (int d : bloom) { lo = Math.min(lo, d); hi = Math.max(hi, d); }
        int ans = hi;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            int run = 0, made = 0;
            for (int day : bloom) {
                if (day <= mid) {
                    if (++run == k) { made++; run = 0; }
                } else run = 0;
            }
            if (made >= m) { ans = mid; hi = mid - 1; }
            else lo = mid + 1;
        }
        return ans;
    }
}
