import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int[] a = nums.clone();
        Arrays.sort(a);
        int best = 1, len = 1;
        for (int i = 1; i < a.length; i++) {
            if (a[i] == a[i - 1]) continue;
            len = (long) a[i] == (long) a[i - 1] + 1 ? len + 1 : 1;
            best = Math.max(best, len);
        }
        return best;
    }
}
