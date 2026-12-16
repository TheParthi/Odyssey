import java.util.*;

class Solution {
    public Integer[] solve(int cap, Op[] ops) {
        // each item: key, value, cnt, last
        List<int[]> items = new ArrayList<>();
        List<Integer> out = new ArrayList<>();
        int time = 0;
        for (Op op : ops) {
            time++;
            int[] e = null;
            for (int[] x : items) if (x[0] == op.key) { e = x; break; }
            if (op.name.equals("get")) {
                if (e == null) { out.add(-1); continue; }
                e[2]++;
                e[3] = time;
                out.add(e[1]);
            } else {
                if (e != null) {
                    e[1] = op.value;
                    e[2]++;
                    e[3] = time;
                } else {
                    if (items.size() == cap) {
                        int v = 0;
                        for (int i = 1; i < items.size(); i++) {
                            int[] a = items.get(i), b = items.get(v);
                            if (a[2] < b[2] || (a[2] == b[2] && a[3] < b[3])) v = i;
                        }
                        items.remove(v);
                    }
                    items.add(new int[] { op.key, op.value, 1, time });
                }
                out.add(null);
            }
        }
        return out.toArray(new Integer[0]);
    }
}
