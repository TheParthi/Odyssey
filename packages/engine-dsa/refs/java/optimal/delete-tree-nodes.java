import java.util.*;

class Solution {
    public int solve(int[] parent, int[] value) {
        int n = parent.length;
        List<List<Integer>> kids = new ArrayList<>();
        for (int i = 0; i < n; i++) kids.add(new ArrayList<>());
        for (int i = 1; i < n; i++) kids.get(parent[i]).add(i);
        int[] order = new int[n];
        int len = 0;
        order[len++] = 0;
        for (int h = 0; h < len; h++) for (int y : kids.get(order[h])) order[len++] = y;
        long[] sum = new long[n];
        for (int i = 0; i < n; i++) sum[i] = value[i];
        int[] count = new int[n];
        Arrays.fill(count, 1);
        for (int k = n - 1; k >= 0; k--) {
            int x = order[k];
            if (sum[x] == 0) count[x] = 0;
            if (x > 0) { sum[parent[x]] += sum[x]; count[parent[x]] += count[x]; }
        }
        return count[0];
    }
}
