import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int[] sorted = nums.clone();
        Arrays.sort(sorted);
        return sorted[sorted.length - 1];
    }
}
