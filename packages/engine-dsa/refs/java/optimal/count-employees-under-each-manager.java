import java.util.*;

class Solution {
    public int[] solve(int n, int[] manager) {
        List<List<Integer>> kids = new ArrayList<>();
        for (int i = 0; i <= n; i++) kids.add(new ArrayList<>());
        for (int v = 2; v <= n; v++) kids.get(manager[v - 2]).add(v);
        int[] order = new int[n];
        int len = 0;
        order[len++] = 1;
        for (int k = 0; k < len; k++) for (int c : kids.get(order[k])) order[len++] = c;
        int[] sub = new int[n + 1];
        for (int k = len - 1; k > 0; k--) {
            int v = order[k];
            sub[manager[v - 2]] += sub[v] + 1;
        }
        return Arrays.copyOfRange(sub, 1, n + 1);
    }
}
