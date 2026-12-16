import java.util.*;

class Solution {
    static final long M = 1000000007L;

    long power(long b, long e) {
        long r = 1;
        b %= M;
        while (e > 0) {
            if ((e & 1) == 1) r = r * b % M;
            b = b * b % M;
            e >>= 1;
        }
        return r;
    }

    public int[] solve(int[][] conversions, int[][] queries) {
        int n = conversions.length + 1;
        List<long[]>[] adj = new List[n];
        for (int i = 0; i < n; i++) adj[i] = new ArrayList<>();
        for (int[] c : conversions) {
            adj[c[0]].add(new long[] { c[1], c[2], 1 });
            adj[c[1]].add(new long[] { c[0], 1, c[2] });
        }
        long[] num = new long[n], den = new long[n];
        num[0] = den[0] = 1;
        int[] queue = new int[n];
        int head = 0, tail = 0;
        queue[tail++] = 0;
        while (head < tail) {
            int u = queue[head++];
            for (long[] e : adj[u]) {
                int v = (int) e[0];
                if (num[v] == 0) {
                    num[v] = num[u] * e[1] % M;
                    den[v] = den[u] * e[2] % M;
                    queue[tail++] = v;
                }
            }
        }
        int[] ans = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int a = queries[q][0], b = queries[q][1];
            ans[q] = (int) (num[b] * den[a] % M * power(den[b] * num[a] % M, M - 2) % M);
        }
        return ans;
    }
}
