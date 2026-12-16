import java.util.*;

class Solution {
    public int[] solve(int n, Op[] ops) {
        boolean[] on = new boolean[n * n * n];
        int[] count = new int[n];
        PriorityQueue<Long> heap = new PriorityQueue<>(Collections.reverseOrder());
        for (int x = 0; x < n; x++) heap.add((long) x);
        List<Integer> answers = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("activate") || o.op.equals("deactivate")) {
                int x = o.a1, y = o.a2, z = o.a3;
                int at = (x * n + y) * n + z;
                boolean act = o.op.equals("activate");
                if (on[at] == act) continue;
                on[at] = act;
                count[x] += act ? 1 : -1;
                heap.add((long) count[x] * n + x);
            } else {
                while (heap.peek() / n != count[(int) (heap.peek() % n)]) heap.poll();
                answers.add((int) (heap.peek() % n));
            }
        }
        return answers.stream().mapToInt(Integer::intValue).toArray();
    }
}
