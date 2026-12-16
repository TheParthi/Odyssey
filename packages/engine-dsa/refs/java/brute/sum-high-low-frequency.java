import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int most = 0, least = Integer.MAX_VALUE;
        for (int x : nums) {
            int count = 0;
            for (int y : nums) if (y == x) count++;
            most = Math.max(most, count);
            least = Math.min(least, count);
        }
        return most + least;
    }
}
