import java.util.*;

class Solution {
    public int[] solve(Op[] ops) {
        ArrayDeque<Integer> times = new ArrayDeque<>();
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("hit")) times.addLast(o.a1);
            else {
                while (!times.isEmpty() && times.peekFirst() <= o.a1 - 300) times.pollFirst();
                out.add(times.size());
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
