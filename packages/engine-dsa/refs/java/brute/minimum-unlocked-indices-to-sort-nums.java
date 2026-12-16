import java.util.*;

class Solution {
    public int solve(int[] nums, int[] locked) {
        int n = nums.length;
        for (int a = 0; a < n; a++) for (int b = a + 1; b < n; b++) if (nums[a] == 3 && nums[b] == 1) return -1;
        int unlocks = 0;
        for (int i = 0; i + 1 < n; i++) {
            int leftMax = 0, rightMin = 4;
            for (int a = 0; a <= i; a++) leftMax = Math.max(leftMax, nums[a]);
            for (int b = i + 1; b < n; b++) rightMin = Math.min(rightMin, nums[b]);
            if (leftMax > rightMin && locked[i] == 1) unlocks++;
        }
        return unlocks;
    }
}
