import java.util.*;

class Solution {
    public Integer[] solve(int cap, Op[] ops) {
        List<int[]> items = new ArrayList<>();
        List<Integer> out = new ArrayList<>();
        for (Op op : ops) {
            int at = -1;
            for (int i = 0; i < items.size(); i++) if (items.get(i)[0] == op.key) { at = i; break; }
            if (op.name.equals("get")) {
                if (at < 0) { out.add(-1); continue; }
                int[] e = items.remove(at);
                items.add(e);
                out.add(e[1]);
            } else {
                if (at >= 0) items.remove(at);
                else if (items.size() == cap) items.remove(0);
                items.add(new int[] { op.key, op.value });
                out.add(null);
            }
        }
        return out.toArray(new Integer[0]);
    }
}
