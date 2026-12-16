import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int lo = 0, hi = nums.length - 1;
        while (lo < hi) { int t = nums[lo]; nums[lo] = nums[hi]; nums[hi] = t; lo++; hi--; }
        return nums;
    }
}
