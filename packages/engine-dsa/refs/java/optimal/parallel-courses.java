import java.util.*;

class Solution {
    public int solve(int n, int[][] relations) {
        int[] indeg = new int[n + 1];
        List<List<Integer>> next = new ArrayList<>();
        for (int i = 0; i <= n; i++) next.add(new ArrayList<>());
        for (int[] r : relations) { next.get(r[0]).add(r[1]); indeg[r[1]]++; }
        List<Integer> level = new ArrayList<>();
        for (int c = 1; c <= n; c++) if (indeg[c] == 0) level.add(c);
        int sem = 0, taken = 0;
        while (!level.isEmpty()) {
            sem++;
            taken += level.size();
            List<Integer> up = new ArrayList<>();
            for (int c : level) for (int b : next.get(c)) if (--indeg[b] == 0) up.add(b);
            level = up;
        }
        return taken == n ? sem : -1;
    }
}
