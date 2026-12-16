import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long count = 0;
        int run = 0;
        for (int i = 0; i < nums.length; i++) {
            run = (i > 0 && nums[i] > nums[i - 1]) ? run + 1 : 1;
            count += run;
        }
        return (int) count;
    }
}
