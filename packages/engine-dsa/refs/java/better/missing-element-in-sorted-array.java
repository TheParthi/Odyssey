import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int need = k;
        for (int i = 1; i < nums.length; i++) {
            int gap = nums[i] - nums[i - 1] - 1;
            if (need <= gap) return nums[i - 1] + need;
            need -= gap;
        }
        return nums[nums.length - 1] + need;
    }
}
