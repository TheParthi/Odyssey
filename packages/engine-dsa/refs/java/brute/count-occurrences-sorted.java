import java.util.*;

class Solution {
    public int solve(int[] nums, int target) {
        int count = 0;
        for (int x : nums) if (x == target) count++;
        return count;
    }
}
