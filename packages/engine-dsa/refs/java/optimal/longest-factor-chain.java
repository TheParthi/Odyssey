import java.util.*;

class Solution {
    private Map<Integer, Integer> memo = new HashMap<>();

    private int chainLength(int v) {
        Integer m = memo.get(v);
        if (m != null) return m;
        long x = v;
        int len = 0;
        while (x > 2) {
            long count = 0;
            for (long d = 1; d * d <= x; d++) if (x % d == 0) count += d * d == x ? 1 : 2;
            x = count;
            len++;
        }
        memo.put(v, len);
        return len;
    }

    public int[] solve(int[] nums, Query[] queries) {
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> a[0] != b[0] ? Integer.compare(b[0], a[0]) : Integer.compare(a[1], b[1]));
        for (int v : nums) heap.add(new int[] { chainLength(v), v });
        List<Integer> out = new ArrayList<>();
        for (Query q : queries) {
            if (q.op.equals("+")) heap.add(new int[] { chainLength(q.a1), q.a1 });
            else if (q.op.equals("?")) out.add(heap.peek()[1]);
            else heap.poll();
        }
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
