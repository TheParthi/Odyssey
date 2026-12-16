import java.util.*;

class Solution {
    static final long M = 1000000007L;

    private long power(long x, long e) {
        long acc = 1;
        x %= M;
        while (e > 0) {
            if ((e & 1) == 1) acc = acc * x % M;
            x = x * x % M;
            e >>= 1;
        }
        return acc;
    }

    public int[] solve(int[][] conversions, int[][] queries) {
        int n = conversions.length + 1;
        List<List<long[]>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] c : conversions) {
            adj.get(c[0]).add(new long[]{c[1], c[2], 1});
            adj.get(c[1]).add(new long[]{c[0], 1, c[2]});
        }
        int[] answer = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            long[] num = new long[n], den = new long[n];
            int a = queries[q][0];
            num[a] = den[a] = 1;
            int[] queue = new int[n];
            int head = 0, tail = 0;
            queue[tail++] = a;
            while (head < tail) {
                int u = queue[head++];
                for (long[] e : adj.get(u)) {
                    int v = (int) e[0];
                    if (num[v] == 0) {
                        num[v] = num[u] * e[1] % M;
                        den[v] = den[u] * e[2] % M;
                        queue[tail++] = v;
                    }
                }
            }
            int b = queries[q][1];
            answer[q] = (int) (num[b] * power(den[b], M - 2) % M);
        }
        return answer;
    }
}
