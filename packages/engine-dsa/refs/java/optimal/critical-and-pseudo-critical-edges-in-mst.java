import java.util.*;

class Solution {
    int[] root;

    int find(int x) {
        while (root[x] != x) x = root[x];
        return x;
    }

    public int[][] solve(int n, int[][] edges) {
        int m = edges.length;
        Integer[] order = new Integer[m];
        for (int i = 0; i < m; i++) order[i] = i;
        Arrays.sort(order, (p, q) -> Integer.compare(edges[p][2], edges[q][2]));
        root = new int[n];
        for (int i = 0; i < n; i++) root[i] = i;
        List<Integer> critical = new ArrayList<>(), pseudo = new ArrayList<>();
        int s = 0;
        while (s < m) {
            int t = s;
            while (t < m && edges[order[t]][2] == edges[order[s]][2]) t++;
            List<int[]> group = new ArrayList<>();
            for (int k = s; k < t; k++) {
                int i = order[k];
                int a = find(edges[i][0]), b = find(edges[i][1]);
                if (a != b) group.add(new int[] { i, a, b });
            }
            for (int[] g : group) {
                int i = g[0], a = g[1], b = g[2];
                Set<Integer> seen = new HashSet<>();
                seen.add(a);
                Deque<Integer> stack = new ArrayDeque<>();
                stack.push(a);
                while (!stack.isEmpty() && !seen.contains(b)) {
                    int x = stack.pop();
                    for (int[] h : group) {
                        if (h[0] == i) continue;
                        int y = h[1] == x ? h[2] : h[2] == x ? h[1] : -1;
                        if (y != -1 && seen.add(y)) stack.push(y);
                    }
                }
                if (seen.contains(b)) pseudo.add(i); else critical.add(i);
            }
            for (int[] g : group) {
                int ra = find(g[1]), rb = find(g[2]);
                if (ra != rb) root[ra] = rb;
            }
            s = t;
        }
        Collections.sort(critical);
        Collections.sort(pseudo);
        int[][] res = new int[2][];
        res[0] = critical.stream().mapToInt(Integer::intValue).toArray();
        res[1] = pseudo.stream().mapToInt(Integer::intValue).toArray();
        return res;
    }
}
