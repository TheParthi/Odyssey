import java.util.*;

class Solution {
    public boolean solve(int[] nums, int k) {
        long most = 0, run = 0;
        for (int i = 0; i < nums.length; i++) {
            run = (i > 0 && nums[i] == nums[i - 1]) ? run + 1 : 1;
            most = Math.max(most, run);
        }
        return most * k <= nums.length;
    }
}
