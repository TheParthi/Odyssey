import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int first = nums[0];
        int last = nums[0];
        for (int x : nums) last = x;
        return first + last;
    }
}
