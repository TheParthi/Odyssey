import java.util.*;

class Solution {
    public int solve(int[] nums, int k, int q) {
        long count = 0;
        int run = 0;
        for (int x : nums) {
            run = x <= q ? run + 1 : 0;
            if (run >= k) count += run - k + 1;
        }
        return (int) count;
    }
}
