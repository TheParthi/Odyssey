import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int[] par = new int[n];
        Arrays.fill(par, -2);
        par[0] = -1;
        int[] order = new int[n];
        int len = 1;
        for (int i = 0; i < len; i++) {
            int x = order[i];
            for (int y : adj.get(x)) if (par[y] == -2) { par[y] = x; order[len++] = y; }
        }
        int[] down1 = new int[n], down2 = new int[n], from1 = new int[n];
        for (int k = 0; k < n; k++) { down1[k] = n - 1 - k; down2[k] = -1; from1[k] = -1; }
        for (int i = n - 1; i > 0; i--) {
            int x = order[i], p = par[x], s = down1[x] + n;
            if (s > down1[p]) { down2[p] = down1[p]; down1[p] = s; from1[p] = x; }
            else if (s > down2[p]) down2[p] = s;
        }
        int[] up = new int[n], answer = new int[n];
        Arrays.fill(up, -1);
        for (int i = 0; i < n; i++) {
            int x = order[i], p = par[x];
            if (p >= 0) {
                int side = from1[p] == x ? down2[p] : down1[p];
                up[x] = n + Math.max(up[p], side);
            }
            answer[x] = n - 1 - (Math.max(down1[x], up[x]) % n);
        }
        return answer;
    }
}
