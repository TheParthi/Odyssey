import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        int[] f = new int[n];
        Map<Integer, Integer> best = new HashMap<>();
        int start = 0;
        for (int i = n - 1; i >= 0; i--) {
            f[i] = 1 + best.getOrDefault(nums[i] + 1, 0);
            best.put(nums[i], Math.max(best.getOrDefault(nums[i], 0), f[i]));
            if (f[i] >= f[start]) start = i;
        }
        List<Integer> picked = new ArrayList<>();
        picked.add(start + 1);
        int cur = start;
        for (int j = start + 1; j < n; j++)
            if (nums[j] == nums[cur] + 1 && f[j] == f[cur] - 1) { picked.add(j + 1); cur = j; }
        int[] out = new int[picked.size()];
        for (int i = 0; i < out.length; i++) out[i] = picked.get(i);
        return out;
    }
}
