import java.util.*;

class Solution {
    private boolean allPlaced(int[] list, boolean[] placed) {
        for (int b : list) {
            if (!placed[b]) return false;
        }
        return true;
    }

    public int[] solve(int n, int m, int[] group, int[][] beforeItems) {
        int[] gid = new int[n];
        for (int i = 0; i < n; i++) gid[i] = group[i] == -1 ? m + i : group[i];
        boolean[] placed = new boolean[n];
        List<Integer> order = new ArrayList<>();
        while (order.size() < n) {
            int start = -1;
            for (int i = 0; i < n && start == -1; i++) {
                boolean free = !placed[i] && allPlaced(beforeItems[i], placed);
                boolean outsideDone = true;
                for (int t = 0; t < n && outsideDone; t++) {
                    if (gid[t] != gid[i]) continue;
                    for (int b : beforeItems[t]) {
                        if (!placed[b] && gid[b] != gid[i]) outsideDone = false;
                    }
                }
                if (free && outsideDone) start = i;
            }
            if (start == -1) return new int[0];
            int g = gid[start];
            int left = 0;
            for (int i = 0; i < n; i++) {
                if (gid[i] == g) left++;
            }
            while (left > 0) {
                int next = -1;
                for (int j = 0; j < n && next == -1; j++) {
                    if (!placed[j] && gid[j] == g && allPlaced(beforeItems[j], placed)) next = j;
                }
                if (next == -1) return new int[0];
                placed[next] = true;
                order.add(next);
                left--;
            }
        }
        int[] r = new int[order.size()];
        for (int i = 0; i < r.length; i++) r[i] = order.get(i);
        return r;
    }
}
