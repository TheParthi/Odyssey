import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int count = 0;
        for (int i = 0; i < nums.length; i++) {
            int greater = 0;
            for (int j = 0; j < nums.length; j++) {
                if (nums[j] > nums[i]) greater++;
            }
            if (greater >= k) count++;
        }
        return count;
    }
}
