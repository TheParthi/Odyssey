import java.util.*;

class Solution {
    public int solve(int n, int[][] relations, int[] time) {
        List<List<Integer>> next = new ArrayList<>();
        for (int i = 0; i <= n; i++) next.add(new ArrayList<>());
        int[] indeg = new int[n + 1];
        for (int[] e : relations) { next.get(e[0]).add(e[1]); indeg[e[1]]++; }
        long[] start = new long[n + 1];
        int[] q = new int[n];
        int head = 0, tail = 0;
        for (int c = 1; c <= n; c++) if (indeg[c] == 0) q[tail++] = c;
        long answer = 0;
        while (head < tail) {
            int u = q[head++];
            long end = start[u] + time[u - 1];
            answer = Math.max(answer, end);
            for (int v : next.get(u)) {
                start[v] = Math.max(start[v], end);
                if (--indeg[v] == 0) q[tail++] = v;
            }
        }
        return (int) answer;
    }
}
