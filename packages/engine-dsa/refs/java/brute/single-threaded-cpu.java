import java.util.*;

class Solution {
    public int[] solve(int[][] tasks) {
        int n = tasks.length;
        boolean[] done = new boolean[n];
        int[] order = new int[n];
        int cnt = 0;
        long time = 0;
        while (cnt < n) {
            int pick = -1;
            for (int i = 0; i < n; i++)
                if (!done[i] && tasks[i][0] <= time && (pick == -1 || tasks[i][1] < tasks[pick][1])) pick = i;
            if (pick == -1) {
                long mn = Long.MAX_VALUE;
                for (int i = 0; i < n; i++) if (!done[i]) mn = Math.min(mn, tasks[i][0]);
                time = mn;
            } else {
                done[pick] = true;
                order[cnt++] = pick;
                time += tasks[pick][1];
            }
        }
        return order;
    }
}
