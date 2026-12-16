import java.util.*;

class Solution {
    static int chainLength(int x) {
        int len = 0;
        while (x > 2) {
            int count = 0;
            for (long d = 1; d * d <= x; d++) if (x % d == 0) count += d * d == x ? 1 : 2;
            x = count;
            len++;
        }
        return len;
    }
    public int[] solve(int[] nums, Query[] queries) {
        List<int[]> items = new ArrayList<>();
        for (int v : nums) items.add(new int[]{chainLength(v), v});
        List<Integer> out = new ArrayList<>();
        for (Query q : queries) {
            if (q.op.equals("+")) { items.add(new int[]{chainLength(q.a1), q.a1}); continue; }
            int best = 0;
            for (int i = 1; i < items.size(); i++) {
                int[] a = items.get(i), b = items.get(best);
                if (a[0] > b[0] || (a[0] == b[0] && a[1] < b[1])) best = i;
            }
            if (q.op.equals("?")) out.add(items.get(best)[1]);
            else items.remove(best);
        }
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
