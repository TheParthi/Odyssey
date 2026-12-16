import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] a = nums.clone();
        for (int end = a.length - 1; end > 0; end--) {
            boolean swapped = false;
            for (int k = 0; k < end; k++) {
                if (a[k] > a[k + 1]) {
                    int t = a[k]; a[k] = a[k + 1]; a[k + 1] = t;
                    swapped = true;
                }
            }
            if (!swapped) break;
        }
        return a;
    }
}
