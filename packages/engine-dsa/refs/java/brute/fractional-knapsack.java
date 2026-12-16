import java.util.*;

class Solution {
    private int[] values, weights;
    private int capacity;
    private double best;

    private void tryOrder(List<Integer> order, List<Integer> left) {
        if (order.size() == values.length) {
            long room = capacity;
            double total = 0;
            for (int i : order) {
                long take = Math.min(weights[i], room);
                total += ((double) values[i] * take) / weights[i];
                room -= take;
            }
            best = Math.max(best, total);
            return;
        }
        for (int i : left) {
            List<Integer> nextOrder = new ArrayList<>(order);
            nextOrder.add(i);
            List<Integer> nextLeft = new ArrayList<>(left);
            nextLeft.remove(Integer.valueOf(i));
            tryOrder(nextOrder, nextLeft);
        }
    }

    public double solve(int[] values, int[] weights, int capacity) {
        this.values = values;
        this.weights = weights;
        this.capacity = capacity;
        best = 0;
        List<Integer> all = new ArrayList<>();
        for (int i = 0; i < values.length; i++) all.add(i);
        tryOrder(new ArrayList<>(), all);
        return best;
    }
}
