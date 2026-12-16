import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length, start = 0, blocks = 0;
        while (start < n) {
            int value = nums[start], lo = start, hi = n - 1;
            while (lo < hi) {
                int mid = (lo + hi + 1) / 2;
                if (nums[mid] == value) lo = mid; else hi = mid - 1;
            }
            blocks++;
            start = lo + 1;
        }
        return blocks;
    }
}
