import java.util.*;

class Solution {
    private int[] lisEnding(int[] a) {
        int[] tails = new int[a.length];
        int[] out = new int[a.length];
        int size = 0;
        for (int i = 0; i < a.length; i++) {
            int lo = 0, hi = size;
            while (lo < hi) {
                int mid = (lo + hi) >>> 1;
                if (tails[mid] < a[i]) lo = mid + 1;
                else hi = mid;
            }
            tails[lo] = a[i];
            if (lo == size) size++;
            out[i] = lo + 1;
        }
        return out;
    }

    public int solve(int[] arr) {
        int n = arr.length;
        int[] inc = lisEnding(arr);
        int[] rev = new int[n];
        for (int i = 0; i < n; i++) rev[i] = arr[n - 1 - i];
        int[] decRev = lisEnding(rev);
        int best = 0;
        for (int i = 0; i < n; i++) best = Math.max(best, inc[i] + decRev[n - 1 - i] - 1);
        return best;
    }
}
