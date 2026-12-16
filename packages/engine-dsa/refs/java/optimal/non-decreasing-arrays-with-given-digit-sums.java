import java.util.*;

class Solution {
    public int solve(int[] digitSum) {
        final long MOD = 1000000007L;
        int[] ds = new int[5001];
        for (int v = 1; v <= 5000; v++) ds[v] = ds[v / 10] + v % 10;
        int[] prev = { -1 };
        long[] ways = { 1 };
        for (int t : digitSum) {
            int cnt = 0;
            for (int v = 0; v <= 5000; v++) if (ds[v] == t) cnt++;
            int[] cur = new int[cnt];
            int idx = 0;
            for (int v = 0; v <= 5000; v++) if (ds[v] == t) cur[idx++] = v;
            long[] next = new long[cnt];
            int j = 0;
            long acc = 0;
            for (int q = 0; q < cnt; q++) {
                while (j < prev.length && prev[j] <= cur[q]) { acc = (acc + ways[j]) % MOD; j++; }
                next[q] = acc;
            }
            prev = cur;
            ways = next;
        }
        long sum = 0;
        for (long w : ways) sum = (sum + w) % MOD;
        return (int) sum;
    }
}
