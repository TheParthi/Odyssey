import java.util.*;

class Solution {
    public int solve(int[] a, int[] b, int k) {
        if (a.length > b.length) return solve(b, a, k);
        int m = a.length, n = b.length;
        int lo = Math.max(0, k - n), hi = Math.min(k, m);
        while (true) {
            int cutA = (lo + hi) >> 1;
            int cutB = k - cutA;
            long leftA = cutA > 0 ? a[cutA - 1] : Long.MIN_VALUE;
            long leftB = cutB > 0 ? b[cutB - 1] : Long.MIN_VALUE;
            long rightA = cutA < m ? a[cutA] : Long.MAX_VALUE;
            long rightB = cutB < n ? b[cutB] : Long.MAX_VALUE;
            if (leftA <= rightB && leftB <= rightA) return (int) Math.max(leftA, leftB);
            if (leftA > rightB) hi = cutA - 1;
            else lo = cutA + 1;
        }
    }
}
