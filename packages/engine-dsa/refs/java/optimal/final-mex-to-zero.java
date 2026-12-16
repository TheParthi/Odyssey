import java.util.*;

class Solution {
    public int[][] solve(int[] nums) {
        int n = nums.length, first = 0, last = 0;
        for (int i = 0; i < n; i++) if (nums[i] == 0) { if (first == 0) first = i + 1; last = i + 1; }
        if (first == 0) return new int[][] { { 1, n } };
        if (last < n) {
            int r = Math.max(last, 2);
            return new int[][] { { 1, r }, { 1, n - r + 1 } };
        }
        if (first > 1) return new int[][] { { 2, n }, { 1, 2 } };
        return new int[][] { { 1, 2 }, { 2, n - 1 }, { 1, 2 } };
    }
}
