import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int count = 0;
        for (int i = 0; i < nums.length; i++) {
            int leftLess = 0, rightLess = 0;
            for (int a = 0; a < i; a++) if (nums[a] < nums[i]) leftLess++;
            for (int b = i + 1; b < nums.length; b++) if (nums[b] < nums[i]) rightLess++;
            if (leftLess >= k && rightLess >= k) count++;
        }
        return count;
    }
}
