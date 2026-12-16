import java.util.*;

class Solution {
    private int[] cnt;

    public int[] solve(int[][] paint) {
        int width = 1;
        for (int[] s : paint) width = Math.max(width, s[1]);
        cnt = new int[4 * width];
        int[] res = new int[paint.length];
        for (int i = 0; i < paint.length; i++) res[i] = go(1, 0, width - 1, paint[i][0], paint[i][1] - 1);
        return res;
    }

    private int go(int node, int lo, int hi, int a, int b) {
        if (b < lo || hi < a || cnt[node] == hi - lo + 1) return 0;
        if (a <= lo && hi <= b) {
            int add = hi - lo + 1 - cnt[node];
            cnt[node] = hi - lo + 1;
            return add;
        }
        int mid = (lo + hi) / 2;
        int got = go(2 * node, lo, mid, a, b) + go(2 * node + 1, mid + 1, hi, a, b);
        cnt[node] = cnt[2 * node] + cnt[2 * node + 1];
        return got;
    }
}
