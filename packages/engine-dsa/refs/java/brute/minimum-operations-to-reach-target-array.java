import java.util.*;

class Solution {
    public int solve(int[] nums, int[] target) {
        int ops = 0;
        for (int i = 0; i < nums.length; i++) {
            if (nums[i] == target[i]) continue;
            boolean seen = false;
            for (int j = 0; j < i; j++) {
                if (nums[j] != target[j] && nums[j] == nums[i]) seen = true;
            }
            if (!seen) ops++;
        }
        return ops;
    }
}
