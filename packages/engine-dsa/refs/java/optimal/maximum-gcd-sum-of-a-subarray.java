import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int n = nums.length;
        long[] pre = new long[n + 1];
        for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + nums[i];
        long best = 0;
        List<int[]> groups = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            List<int[]> next = new ArrayList<>();
            for (int[] gr : groups) {
                int g = gcd(gr[1], nums[i]);
                if (next.isEmpty() || next.get(next.size() - 1)[1] != g) next.add(new int[] { gr[0], g });
            }
            if (next.isEmpty() || next.get(next.size() - 1)[1] != nums[i]) next.add(new int[] { i, nums[i] });
            groups = next;
            for (int[] gr : groups) if (i - gr[0] + 1 >= k) best = Math.max(best, (pre[i + 1] - pre[gr[0]]) * gr[1]);
        }
        return (int) best;
    }

    private static int gcd(int a, int b) {
        while (b != 0) { int t = a % b; a = b; b = t; }
        return a;
    }
}
