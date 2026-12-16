import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] a = nums.clone();
        for (int i = 0; i < a.length - 1; i++) {
            int m = i;
            for (int k = i + 1; k < a.length; k++) {
                if (a[k] < a[m]) m = k;
            }
            int t = a[i]; a[i] = a[m]; a[m] = t;
        }
        return a;
    }
}
