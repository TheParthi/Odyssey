import java.util.*;

class Solution {
    public int[] solve(Op[] ops) {
        Map<Integer, Integer> price = new HashMap<>();
        int latest = 0;
        PriorityQueue<int[]> low = new PriorityQueue<>((x, y) -> Integer.compare(x[0], y[0]));
        PriorityQueue<int[]> high = new PriorityQueue<>((x, y) -> Integer.compare(y[0], x[0]));
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("update")) {
                price.put(o.a1, o.a2);
                latest = Math.max(latest, o.a1);
                low.add(new int[] { o.a2, o.a1 });
                high.add(new int[] { o.a2, o.a1 });
            } else if (o.op.equals("current")) {
                out.add(price.get(latest));
            } else {
                PriorityQueue<int[]> h = o.op.equals("maximum") ? high : low;
                while (h.peek()[0] != price.get(h.peek()[1])) h.poll();
                out.add(h.peek()[0]);
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
