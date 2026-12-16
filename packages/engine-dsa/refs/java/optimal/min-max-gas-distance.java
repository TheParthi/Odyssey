import java.util.*;

class Solution {
    public double solve(int[] arr, int k) {
        double lo = 0, hi = 0;
        for (int i = 1; i < arr.length; i++) hi = Math.max(hi, arr[i] - arr[i - 1]);
        while (hi - lo > 1e-6) {
            double mid = (lo + hi) / 2;
            long need = 0;
            for (int i = 1; i < arr.length; i++) need += (long) Math.ceil((arr[i] - arr[i - 1]) / mid) - 1;
            if (need <= k) hi = mid;
            else lo = mid;
        }
        double best = 0;
        for (int i = 1; i < arr.length; i++) {
            double gap = arr[i] - arr[i - 1];
            best = Math.max(best, gap / Math.ceil(gap / hi));
        }
        return Math.floor(best * 1e6 + 0.5) / 1e6;
    }
}
