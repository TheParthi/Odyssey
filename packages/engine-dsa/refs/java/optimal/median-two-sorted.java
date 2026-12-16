import java.util.*;

class Solution {
    public double solve(int[] arr1, int[] arr2) {
        int[] a = arr1.length <= arr2.length ? arr1 : arr2;
        int[] b = arr1.length <= arr2.length ? arr2 : arr1;
        int total = a.length + b.length;
        int half = (total + 1) / 2;
        int lo = 0, hi = a.length;
        while (true) {
            int cut1 = lo + (hi - lo) / 2;
            int cut2 = half - cut1;
            double l1 = cut1 > 0 ? a[cut1 - 1] : Double.NEGATIVE_INFINITY;
            double r1 = cut1 < a.length ? a[cut1] : Double.POSITIVE_INFINITY;
            double l2 = cut2 > 0 ? b[cut2 - 1] : Double.NEGATIVE_INFINITY;
            double r2 = cut2 < b.length ? b[cut2] : Double.POSITIVE_INFINITY;
            if (l1 <= r2 && l2 <= r1) {
                if (total % 2 == 1) return Math.max(l1, l2);
                return (Math.max(l1, l2) + Math.min(r1, r2)) / 2;
            }
            if (l1 > r2) hi = cut1 - 1;
            else lo = cut1 + 1;
        }
    }
}
