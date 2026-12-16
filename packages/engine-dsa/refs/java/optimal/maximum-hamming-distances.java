import java.util.*;

class Solution {
    public int[] solve(int[] nums, int m) {
        int full = (1 << m) - 1;
        int[] dist = new int[1 << m];
        Arrays.fill(dist, -1);
        int[] queue = new int[1 << m];
        int head = 0, tail = 0;
        for (int x : nums) {
            if (dist[x] == -1) {
                dist[x] = 0;
                queue[tail++] = x;
            }
        }
        while (head < tail) {
            int x = queue[head++];
            for (int b = 0; b < m; b++) {
                int y = x ^ (1 << b);
                if (dist[y] == -1) {
                    dist[y] = dist[x] + 1;
                    queue[tail++] = y;
                }
            }
        }
        int[] ans = new int[nums.length];
        for (int i = 0; i < nums.length; i++) ans[i] = m - dist[nums[i] ^ full];
        return ans;
    }
}
