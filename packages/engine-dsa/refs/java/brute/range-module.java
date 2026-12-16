import java.util.*;

class RangeModule {
    private final Set<Integer> cells = new HashSet<>();

    void addRange(int left, int right) {
        for (int x = left; x < right; x++) cells.add(x);
    }

    void removeRange(int left, int right) {
        for (int x = left; x < right; x++) cells.remove(x);
    }

    boolean queryRange(int left, int right) {
        for (int x = left; x < right; x++) if (!cells.contains(x)) return false;
        return true;
    }
}

class Solution {
    public boolean[] solve(Op[] ops) {
        RangeModule rm = new RangeModule();
        List<Boolean> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("add")) rm.addRange(o.a1, o.a2);
            else if (o.op.equals("remove")) rm.removeRange(o.a1, o.a2);
            else out.add(rm.queryRange(o.a1, o.a2));
        }
        boolean[] r = new boolean[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
