import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] a = nums.clone();
        for (int i = 0; i < a.length; i++) {
            int m = i;
            for (int j = i + 1; j < a.length; j++)
                if (Math.abs(a[j]) < Math.abs(a[m]) || (Math.abs(a[j]) == Math.abs(a[m]) && a[j] < a[m])) m = j;
            int t = a[i]; a[i] = a[m]; a[m] = t;
        }
        return a;
    }
}
