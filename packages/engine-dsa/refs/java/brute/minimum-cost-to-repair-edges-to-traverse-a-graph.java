import java.util.*;

class Solution {
    public int solve(int n, int[][] edges, int k) {
        TreeSet<Integer> set = new TreeSet<>();
        for (int[] e : edges) set.add(e[2]);
        for (int money : set) {
            int[] d = new int[n];
            Arrays.fill(d, -1);
            d[0] = 0;
            List<Integer> queue = new ArrayList<>();
            queue.add(0);
            for (int h = 0; h < queue.size(); h++) {
                int x = queue.get(h);
                for (int[] e : edges) {
                    int y = e[0] == x ? e[1] : e[1] == x ? e[0] : -1;
                    if (y != -1 && e[2] <= money && d[y] == -1) { d[y] = d[x] + 1; queue.add(y); }
                }
            }
            if (d[n - 1] != -1 && d[n - 1] <= k) return money;
        }
        return -1;
    }
}
