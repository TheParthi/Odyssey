import java.util.*;

class Solution {
    public double[] solve(int[] arr) {
        PriorityQueue<Integer> low = new PriorityQueue<>(Collections.reverseOrder()), high = new PriorityQueue<>();
        double[] out = new double[arr.length];
        int i = 0;
        for (int x : arr) {
            if (low.isEmpty() || x <= low.peek()) low.add(x); else high.add(x);
            if (low.size() > high.size() + 1) high.add(low.poll());
            else if (high.size() > low.size()) low.add(high.poll());
            out[i++] = low.size() > high.size() ? low.peek() : ((double) low.peek() + high.peek()) / 2;
        }
        return out;
    }
}
