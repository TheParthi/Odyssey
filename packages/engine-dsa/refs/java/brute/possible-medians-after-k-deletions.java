import java.util.*;

class Solution {
    public int[] solve(int[] nums, int K) {
        int n = nums.length;
        int keep = n - K;
        TreeSet<Integer> found = new TreeSet<>();
        for (int mask = 0; mask < (1 << n); mask++) {
            List<Integer> kept = new ArrayList<>();
            for (int i = 0; i < n; i++) if (((mask >> i) & 1) == 1) kept.add(nums[i]);
            if (kept.size() != keep) continue;
            Collections.sort(kept);
            found.add(kept.get((keep + 1) / 2 - 1));
        }
        int[] out = new int[found.size()];
        int p = 0;
        for (int x : found) out[p++] = x;
        return out;
    }
}
