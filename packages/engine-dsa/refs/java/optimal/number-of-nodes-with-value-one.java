import java.util.*;

class Solution {
    public int solve(int n, int[] queries) {
        int[] odd = new int[n + 1];
        for (int q : queries) odd[q] ^= 1;
        int[] bit = new int[n + 1];
        int count = 0;
        for (int v = 1; v <= n; v++) {
            int above = v == 1 ? 0 : bit[v / 2];
            bit[v] = above ^ odd[v];
            count += bit[v];
        }
        return count;
    }
}
