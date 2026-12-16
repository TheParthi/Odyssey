import java.util.*;

class StockPrice {
    private final Map<Integer, Integer> price = new HashMap<>();
    private int latest = 0;

    void update(int timestamp, int p) {
        price.put(timestamp, p);
        latest = Math.max(latest, timestamp);
    }

    int current() {
        return price.get(latest);
    }

    int maximum() {
        int best = 0;
        for (int p : price.values()) best = Math.max(best, p);
        return best;
    }

    int minimum() {
        int best = Integer.MAX_VALUE;
        for (int p : price.values()) best = Math.min(best, p);
        return best;
    }
}

class Solution {
    public int[] solve(Op[] ops) {
        StockPrice sp = new StockPrice();
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("update")) sp.update(o.a1, o.a2);
            else if (o.op.equals("current")) out.add(sp.current());
            else if (o.op.equals("maximum")) out.add(sp.maximum());
            else out.add(sp.minimum());
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
