import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] a = nums.clone();
        for (int end = a.length - 1; end > 0; end--) {
            int m = 0;
            for (int k = 1; k <= end; k++) if (a[k] > a[m]) m = k;
            int t = a[m]; a[m] = a[end]; a[end] = t;
        }
        return a;
    }
}
