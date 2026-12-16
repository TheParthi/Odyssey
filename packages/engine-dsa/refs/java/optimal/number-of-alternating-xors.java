import java.util.*;

class Solution {
    public int solve(int[] nums, int target1, int target2) {
        final long MOD = 1000000007L;
        Map<Integer, Long> needOne = new HashMap<>(), needTwo = new HashMap<>();
        needOne.put(0, 1L);
        int pre = 0;
        long endOne = 0, endTwo = 0;
        for (int x : nums) {
            pre ^= x;
            endOne = needOne.getOrDefault(pre ^ target1, 0L);
            endTwo = needTwo.getOrDefault(pre ^ target2, 0L);
            needTwo.put(pre, (needTwo.getOrDefault(pre, 0L) + endOne) % MOD);
            needOne.put(pre, (needOne.getOrDefault(pre, 0L) + endTwo) % MOD);
        }
        return (int) ((endOne + endTwo) % MOD);
    }
}
