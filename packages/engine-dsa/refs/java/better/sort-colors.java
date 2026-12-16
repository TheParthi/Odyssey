import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int c0 = 0, c1 = 0;
        for (int v : nums) {
            if (v == 0) c0++;
            else if (v == 1) c1++;
        }
        for (int k = 0; k < nums.length; k++) nums[k] = k < c0 ? 0 : k < c0 + c1 ? 1 : 2;
        return nums;
    }
}
