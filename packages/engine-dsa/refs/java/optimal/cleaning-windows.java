import java.util.*;

class Solution {
    public int solve(int[] windows, int h) {
        if (windows.length > h) return -1;
        int lo = 1, hi = 0;
        for (int x : windows) hi = Math.max(hi, x);
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            long hours = 0;
            for (int x : windows) hours += (x + (long) mid - 1) / mid;
            if (hours <= h) hi = mid; else lo = mid + 1;
        }
        return lo;
    }
}
