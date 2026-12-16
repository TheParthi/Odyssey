import java.util.*;

class Solution {
    public int[] solve(int[] count, int[] upgrade, int[] sell, int[] money) {
        int[] ans = new int[count.length];
        for (int i = 0; i < count.length; i++) {
            int lo = 0;
            int hi = count[i];
            while (lo < hi) {
                int mid = lo + (hi - lo + 1) / 2;
                if ((long) mid * upgrade[i] <= (long) money[i] + (long) (count[i] - mid) * sell[i]) {
                    lo = mid;
                } else {
                    hi = mid - 1;
                }
            }
            ans[i] = lo;
        }
        return ans;
    }
}
