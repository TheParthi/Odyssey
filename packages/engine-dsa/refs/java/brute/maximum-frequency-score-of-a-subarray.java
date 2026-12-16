import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        final long MOD = 1000000007L;
        long best = 0;
        for (int start = 0; start + k <= nums.length; start++) {
            Map<Integer, Integer> count = new HashMap<>();
            for (int i = start; i < start + k; i++) count.merge(nums[i], 1, Integer::sum);
            long score = 0;
            for (Map.Entry<Integer, Integer> e : count.entrySet()) {
                long p = 1;
                for (int t = 0; t < e.getValue(); t++) p = p * e.getKey() % MOD;
                score = (score + p) % MOD;
            }
            if (score > best) best = score;
        }
        return (int) best;
    }
}
