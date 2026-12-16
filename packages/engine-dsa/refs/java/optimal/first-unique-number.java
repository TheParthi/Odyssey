import java.util.*;

class Solution {
    Map<Integer, Integer> count = new HashMap<>();
    List<Integer> q = new ArrayList<>();
    int head = 0;

    void add(int v) {
        int c = count.getOrDefault(v, 0);
        count.put(v, c + 1);
        if (c == 0) q.add(v);
    }

    public int[] solve(int[] nums, Op[] ops) {
        for (int x : nums) add(x);
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("show")) {
                while (head < q.size() && count.get(q.get(head)) > 1) head++;
                out.add(head < q.size() ? q.get(head) : -1);
            } else add(o.a1);
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
