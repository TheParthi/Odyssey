import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int n = Math.max(0, nums.length - k);
        return Arrays.copyOf(nums, n);
    }
}
