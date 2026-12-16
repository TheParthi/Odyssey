import java.util.*;

class Solution {
    public int solve(int[] nums, int target) {
        int last = -1;
        for (int i = 0; i < nums.length; i++) {
            if (nums[i] == target) {
                last = i;
            }
        }
        return last;
    }
}
