import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int[] sorted = nums.clone();
        Arrays.sort(sorted);
        int largest = sorted[sorted.length - 1];
        for (int i = sorted.length - 2; i >= 0; i--) if (sorted[i] != largest) return sorted[i];
        return -1;
    }
}
