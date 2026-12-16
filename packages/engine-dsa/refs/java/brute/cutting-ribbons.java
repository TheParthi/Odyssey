import java.util.*;

class Solution {
    public int solve(int[] ribbons, int k) {
        int longest = 0;
        for (int r : ribbons) {
            longest = Math.max(longest, r);
        }
        for (int x = longest; x >= 1; x--) {
            long pieces = 0;
            for (int r : ribbons) {
                pieces += r / x;
            }
            if (pieces >= k) {
                return x;
            }
        }
        return 0;
    }
}
