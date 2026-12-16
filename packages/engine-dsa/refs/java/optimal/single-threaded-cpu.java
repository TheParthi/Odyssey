import java.util.*;

class Solution {
    public int[] solve(int[][] tasks) {
        int n = tasks.length;
        Integer[] idx = new Integer[n];
        for (int i = 0; i < n; i++) idx[i] = i;
        Arrays.sort(idx, (a, b) -> tasks[a][0] != tasks[b][0] ? Integer.compare(tasks[a][0], tasks[b][0]) : a - b);
        PriorityQueue<Integer> ready = new PriorityQueue<>((a, b) -> tasks[a][1] != tasks[b][1] ? Integer.compare(tasks[a][1], tasks[b][1]) : a - b);
        int[] order = new int[n];
        long clock = 1;
        int p = 0, k = 0;
        while (k < n) {
            while (p < n && tasks[idx[p]][0] <= clock) ready.add(idx[p++]);
            if (ready.isEmpty()) { clock = Math.max(clock, tasks[idx[p]][0]); continue; }
            int t = ready.poll();
            order[k++] = t;
            clock += tasks[t][1];
        }
        return order;
    }
}
