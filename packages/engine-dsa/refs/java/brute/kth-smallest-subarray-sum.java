import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        List<Integer> sums = new ArrayList<>();
        for (int i = 0; i < nums.length; i++) {
            int run = 0;
            for (int j = i; j < nums.length; j++) {
                run += nums[j];
                sums.add(run);
            }
        }
        Collections.sort(sums);
        return sums.get(k - 1);
    }
}
