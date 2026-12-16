import java.util.*;

class Solution {
    public int solve(int[] nums) {
        for (int i = 0; i < nums.length; i++) {
            long left = 0;
            for (int a = 0; a < i; a++) left += nums[a];
            long right = 0;
            for (int b = i + 1; b < nums.length; b++) right += nums[b];
            if (left == right) return i;
        }
        return -1;
    }
}
