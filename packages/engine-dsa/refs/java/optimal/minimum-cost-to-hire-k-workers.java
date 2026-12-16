import java.util.*;

class Solution {
    public double solve(int[] quality, int[] wage, int k) {
        int n = quality.length;
        Integer[] idx = new Integer[n];
        for (int i = 0; i < n; i++) idx[i] = i;
        Arrays.sort(idx, (a, b) -> Long.compare((long) wage[a] * quality[b], (long) wage[b] * quality[a]));
        PriorityQueue<Integer> heap = new PriorityQueue<>(Collections.reverseOrder());
        long sum = 0;
        double best = Double.MAX_VALUE;
        for (int c : idx) {
            heap.add(quality[c]);
            sum += quality[c];
            if (heap.size() > k) sum -= heap.poll();
            if (heap.size() == k) best = Math.min(best, (double) wage[c] / quality[c] * sum);
        }
        return best;
    }
}
