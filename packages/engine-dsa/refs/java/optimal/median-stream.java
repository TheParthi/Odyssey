import java.util.*;

class Solution {
    public double[] solve(Op[] ops) {
        PriorityQueue<Integer> low = new PriorityQueue<>(Collections.reverseOrder());
        PriorityQueue<Integer> high = new PriorityQueue<>();
        List<Double> out = new ArrayList<>();
        for (Op op : ops) {
            if (op.type.equals("add")) {
                low.add(op.value);
                high.add(low.poll());
                if (high.size() > low.size()) low.add(high.poll());
            } else if (low.size() > high.size()) {
                out.add((double) low.peek());
            } else {
                out.add(((double) low.peek() + high.peek()) / 2);
            }
        }
        double[] res = new double[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
