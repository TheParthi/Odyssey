import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int count = 0;
        for (int x : nums) if (x % 2 == 1) count++;
        return count;
    }
}
