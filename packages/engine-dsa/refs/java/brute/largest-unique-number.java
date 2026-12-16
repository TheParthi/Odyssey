import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int best = -1;
        for (int i = 0; i < nums.length; i++) {
            int count = 0;
            for (int j = 0; j < nums.length; j++) {
                if (nums[j] == nums[i]) {
                    count++;
                }
            }
            if (count == 1 && nums[i] > best) {
                best = nums[i];
            }
        }
        return best;
    }
}
