import java.util.*;

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        final long MOD = 1000000007L;
        Map<Integer, Long> ways = new HashMap<>();
        long count = 0;
        for (int i = 0; i < nums1.length; i++) {
            ways.merge(0, 1L, (x, y) -> (x + y) % MOD);
            Map<Integer, Long> next = new HashMap<>();
            for (Map.Entry<Integer, Long> e : ways.entrySet()) {
                next.merge(e.getKey() + nums1[i], e.getValue(), (x, y) -> (x + y) % MOD);
                next.merge(e.getKey() - nums2[i], e.getValue(), (x, y) -> (x + y) % MOD);
            }
            ways = next;
            count = (count + ways.getOrDefault(0, 0L)) % MOD;
        }
        return (int) count;
    }
}
