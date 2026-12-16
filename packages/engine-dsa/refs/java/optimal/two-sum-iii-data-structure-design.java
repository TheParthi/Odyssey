import java.util.*;

class TwoSum {
    Map<Integer, Integer> count = new LinkedHashMap<>();
    void add(int number) { count.merge(number, 1, Integer::sum); }
    boolean find(int value) {
        for (Map.Entry<Integer, Integer> e : count.entrySet()) {
            long y = (long) value - e.getKey();
            if (y != e.getKey() && y >= Integer.MIN_VALUE && y <= Integer.MAX_VALUE && count.containsKey((int) y)) return true;
            if (y == e.getKey() && e.getValue() >= 2) return true;
        }
        return false;
    }
}

class Solution {
    public boolean[] solve(Op[] ops) {
        TwoSum sums = new TwoSum();
        List<Boolean> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("add")) sums.add(o.a1);
            else out.add(sums.find(o.a1));
        }
        boolean[] r = new boolean[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
