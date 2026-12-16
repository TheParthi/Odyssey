import java.util.*;

class Solution {
    private long best;

    private void tryOrder(List<Integer> order, List<Integer> left) {
        if (left.isEmpty()) {
            long clock = 0, waited = 0;
            for (int b : order) {
                waited += clock;
                clock += b;
            }
            best = Math.min(best, waited);
            return;
        }
        for (int k = 0; k < left.size(); k++) {
            List<Integer> nextOrder = new ArrayList<>(order);
            nextOrder.add(left.get(k));
            List<Integer> nextLeft = new ArrayList<>(left);
            nextLeft.remove(k);
            tryOrder(nextOrder, nextLeft);
        }
    }

    public int solve(int[] bt) {
        best = Long.MAX_VALUE;
        List<Integer> all = new ArrayList<>();
        for (int b : bt) all.add(b);
        tryOrder(new ArrayList<>(), all);
        return (int) Math.floorDiv(best, (long) bt.length);
    }
}
