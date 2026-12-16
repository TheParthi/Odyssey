import java.util.*;

class Solution {
    public int[] solve(int a, int b) {
        HashMap<Long, Long> from = new HashMap<>();
        from.put((long) a, 0L);
        ArrayDeque<Long> queue = new ArrayDeque<>();
        queue.add((long) a);
        while (!queue.isEmpty()) {
            long x = queue.poll();
            if (x == b) break;
            for (long y : new long[]{x * 2, x * 10 + 1}) {
                if (y <= b && !from.containsKey(y)) { from.put(y, x); queue.add(y); }
            }
        }
        if (!from.containsKey((long) b)) return new int[0];
        LinkedList<Integer> path = new LinkedList<>();
        path.add(b);
        while (path.getFirst() != a) path.addFirst((int) (long) from.get((long) path.getFirst()));
        return path.stream().mapToInt(Integer::intValue).toArray();
    }
}
