import java.util.*;

class Solution {
    public Integer[] solve(Op[] ops) {
        ArrayDeque<long[]> st = new ArrayDeque<>();
        PriorityQueue<long[]> heap = new PriorityQueue<>((a, b) -> a[0] != b[0] ? Long.compare(b[0], a[0]) : Long.compare(b[1], a[1]));
        Set<Long> gone = new HashSet<>();
        long count = 0;
        Integer[] out = new Integer[ops.length];
        for (int k = 0; k < ops.length; k++) {
            String op = ops[k].op;
            if (op.equals("push")) {
                long[] e = { ops[k].a1, count++ };
                st.push(e); heap.add(e);
                out[k] = null;
                continue;
            }
            if (op.equals("pop") || op.equals("top")) {
                while (gone.contains(st.peek()[1])) gone.remove(st.pop()[1]);
                long[] e = op.equals("pop") ? st.pop() : st.peek();
                if (op.equals("pop")) gone.add(e[1]);
                out[k] = (int) e[0];
            } else {
                while (gone.contains(heap.peek()[1])) gone.remove(heap.poll()[1]);
                long[] e = op.equals("popMax") ? heap.poll() : heap.peek();
                if (op.equals("popMax")) gone.add(e[1]);
                out[k] = (int) e[0];
            }
        }
        return out;
    }
}
