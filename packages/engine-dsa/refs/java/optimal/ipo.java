import java.util.*;

class Solution {
    public int solve(int k, int w, int[] profits, int[] capital) {
        int n = profits.length;
        Integer[] idx = new Integer[n];
        for (int i = 0; i < n; i++) idx[i] = i;
        Arrays.sort(idx, (a, b) -> capital[a] - capital[b]);
        PriorityQueue<Integer> heap = new PriorityQueue<>(Collections.reverseOrder());
        int p = 0;
        for (int r = 0; r < k; r++) {
            while (p < n && capital[idx[p]] <= w) heap.add(profits[idx[p++]]);
            if (heap.isEmpty()) break;
            w += heap.poll();
        }
        return w;
    }
}
