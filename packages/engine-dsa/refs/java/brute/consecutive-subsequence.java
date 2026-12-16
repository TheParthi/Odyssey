import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        int[] f = new int[n];
        Arrays.fill(f, 1);
        for (int i = n - 1; i >= 0; i--)
            for (int j = i + 1; j < n; j++)
                if (nums[j] == nums[i] + 1 && f[j] + 1 > f[i]) f[i] = f[j] + 1;
        int start = 0;
        for (int i = 1; i < n; i++) if (f[i] > f[start]) start = i;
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
