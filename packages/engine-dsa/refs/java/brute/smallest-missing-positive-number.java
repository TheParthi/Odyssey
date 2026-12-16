import java.util.*;

class Solution {
    public int solve(long[] nums) {
        for (long c = 1; c <= nums.length + 1; c++) {
            boolean found = false;
            for (long x : nums) if (x == c) found = true;
            if (!found) return (int) c;
        }
        return nums.length + 1;
    }
}
