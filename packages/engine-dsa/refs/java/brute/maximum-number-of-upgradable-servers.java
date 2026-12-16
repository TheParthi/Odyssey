import java.util.*;

class Solution {
    public int[] solve(int[] count, int[] upgrade, int[] sell, int[] money) {
        int[] ans = new int[count.length];
        for (int i = 0; i < count.length; i++) {
            int x = count[i];
            while (x > 0 && (long) x * upgrade[i] > (long) money[i] + (long) (count[i] - x) * sell[i]) {
                x--;
            }
            ans[i] = x;
        }
        return ans;
    }
}
