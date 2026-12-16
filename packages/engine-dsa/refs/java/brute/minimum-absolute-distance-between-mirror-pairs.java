import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int best = -1;
        for (int i = 0; i < nums.length; i++) {
            int target = rev(nums[i]);
            for (int j = i + 1; j < nums.length; j++) {
                if (nums[j] == target) {
                    if (best == -1 || j - i < best) best = j - i;
                    break;
                }
            }
        }
        return best;
    }

    private int rev(int x) {
        int r = 0;
        while (x > 0) {
            r = r * 10 + x % 10;
            x /= 10;
        }
        return r;
    }
}
