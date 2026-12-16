import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int i = -1, count = 0;
        while (count != 2) {
            i++;
            count = 0;
            for (int j = 0; j < nums.length; j++) if (nums[j] == nums[i]) count++;
        }
        return nums[i];
    }
}
